package com.nook.api.modules.assistente.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nook.api.modules.anotacoes.service.AnotacaoService;
import com.nook.api.modules.materias.service.MateriaService;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/assistente")
public class AssistenteController {
    private static final Logger log = LoggerFactory.getLogger(AssistenteController.class);
    private final AnotacaoService anotacoes;
    private final MateriaService materias;
    private final ObjectMapper json;
    private final RestClient cliente = RestClient.create("https://api.groq.com/openai/v1");
    @Value("${GROQ_API_KEY:}") private String chave;
    public AssistenteController(AnotacaoService anotacoes, MateriaService materias, ObjectMapper json) {
        this.anotacoes = anotacoes; this.materias = materias; this.json = json;
    }
    public record Mensagem(String role, String content) {}
    public record Pedido(List<Mensagem> mensagens) {}
    @PostMapping(value = "/documento", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> lerDocumento(@RequestParam("arquivo") MultipartFile arquivo) {
        String nome = Optional.ofNullable(arquivo.getOriginalFilename()).orElse("");
        if (arquivo.isEmpty() || arquivo.getSize() > 5 * 1024 * 1024)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie um arquivo de até 5 MB.");
        try {
            String texto;
            if (nome.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
                try (var pdf = Loader.loadPDF(arquivo.getBytes())) {
                    if (pdf.getNumberOfPages() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O PDF deve ter no máximo 100 páginas.");
                    texto = new PDFTextStripper().getText(pdf);
                }
            } else if (nome.toLowerCase(Locale.ROOT).endsWith(".txt") || nome.toLowerCase(Locale.ROOT).endsWith(".md")) {
                texto = StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(arquivo.getBytes())).toString();
            } else throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie um PDF, TXT ou Markdown.");
            texto = texto.trim();
            if (texto.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não encontrei texto no documento. PDFs digitalizados precisam de reconhecimento de texto.");
            if (texto.length() > 20000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O documento é muito longo. Envie até 20 mil caracteres por vez.");
            return Map.of("nome", nome, "texto", texto);
        } catch (ResponseStatusException e) { throw e; }
        catch (Exception e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ler o documento. Confira se ele não está protegido."); }
    }
    @PostMapping
    public Map<String, Object> conversar(@RequestBody Pedido pedido) {
        if (chave.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Configure GROQ_API_KEY no backend.");
        if (pedido.mensagens() == null || pedido.mensagens().isEmpty() || pedido.mensagens().size() > 50)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Histórico inválido.");
        List<Object> mensagens = new ArrayList<>();
        mensagens.add(Map.of("role", "system", "content", "Você é Bambi, assistente de estudos do Nook. Responda em português, explique conteúdos e crie exemplos, flashcards e quizzes. Consulte as ferramentas quando perguntarem sobre conteúdos cadastrados. Quando pedirem para criar flashcards ou quiz, use a ferramenta correspondente para preparar uma proposta estruturada. O usuário precisa confirmar antes de salvar. Nunca diga que já salvou."));
        for (Mensagem m : pedido.mensagens()) {
            if (!("user".equals(m.role()) || "assistant".equals(m.role())) || m.content() == null || m.content().length() > 24000)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mensagem inválida.");
            mensagens.add(Map.of("role", m.role(), "content", m.content()));
        }
        var ferramentas = List.of(ferramenta("listar_materias", "Lista as matérias cadastradas"), ferramenta("listar_anotacoes", "Lista as anotações cadastradas"), proposta("propor_flashcards", false), proposta("propor_quiz", true));
        List<Map<String, Object>> propostas = new ArrayList<>();
        try {
            for (int rodada = 0; rodada < 4; rodada++) {
                JsonNode resposta = cliente.post().uri("/chat/completions").header("Authorization", "Bearer " + chave)
                    .contentType(MediaType.APPLICATION_JSON).body(Map.of("model", "openai/gpt-oss-20b", "messages", mensagens, "tools", ferramentas)).retrieve().body(JsonNode.class);
                JsonNode mensagem = resposta.path("choices").path(0).path("message");
                JsonNode chamadas = mensagem.path("tool_calls");
                if (!chamadas.isArray() || chamadas.isEmpty()) return Map.of("resposta", mensagem.path("content").asText("Preparei o conteúdo para sua revisão."), "propostas", propostas);
                mensagens.add(json.convertValue(mensagem, Map.class));
                for (JsonNode chamada : chamadas) {
                    String nome = chamada.path("function").path("name").asText();
                    if (nome.equals("propor_flashcards") || nome.equals("propor_quiz")) {
                        JsonNode dados = json.readTree(chamada.path("function").path("arguments").asText());
                        if (!dados.isObject()) throw new IllegalArgumentException("Proposta inválida");
                        propostas.add(Map.of("tipo", nome.equals("propor_flashcards") ? "flashcards" : "quiz", "dados", dados));
                        mensagens.add(Map.of("role", "tool", "tool_call_id", chamada.path("id").asText(), "content", "Proposta preparada para conferência e confirmação; ainda não foi salva."));
                        continue;
                    }
                    Object resultado = switch (nome) {
                        case "listar_materias" -> materias.list();
                        case "listar_anotacoes" -> anotacoes.list(null);
                        default -> Map.of("erro", "Ferramenta desconhecida");
                    };
                    mensagens.add(Map.of("role", "tool", "tool_call_id", chamada.path("id").asText(), "content", json.writeValueAsString(resultado)));
                }
                if (!propostas.isEmpty()) return Map.of("resposta", "Preparei este conteúdo. Confira e confirme se deseja salvá-lo.", "propostas", propostas);
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "O assistente não concluiu a consulta.");
        } catch (ResponseStatusException e) { throw e; }
        catch (Exception e) {
            if (e instanceof RestClientResponseException erro) log.warn("Falha na Groq: HTTP {}", erro.getStatusCode());
            else log.warn("Falha ao consultar assistente: {}", e.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Não foi possível consultar o assistente. Tente novamente.");
        }
    }
    private Map<String,Object> proposta(String nome, boolean quiz) {
        Map<String,Object> texto = Map.of("type", "string");
        Map<String,Object> item;
        if (quiz) {
            Map<String,Object> alternativa = objeto(Map.of("rotulo", texto, "correta", Map.of("type", "boolean")), List.of("rotulo", "correta"));
            item = objeto(Map.of("pergunta", texto, "explicacao", texto, "alternativas", Map.of("type", "array", "items", alternativa, "minItems", 2, "maxItems", 8)), List.of("pergunta", "explicacao", "alternativas"));
        } else item = objeto(Map.of("pergunta", texto, "resposta", texto), List.of("pergunta", "resposta"));
        Map<String,Object> parametros = objeto(Map.of("titulo", texto, "materiaNome", texto, "itens", Map.of("type", "array", "items", item, "minItems", 1, "maxItems", 20)), List.of("titulo", "materiaNome", "itens"));
        return Map.of("type", "function", "function", Map.of("name", nome, "description", quiz ? "Prepara um quiz com uma alternativa correta por questão para o usuário confirmar" : "Prepara flashcards para o usuário confirmar", "parameters", parametros));
    }
    private Map<String,Object> objeto(Map<String,Object> propriedades, List<String> obrigatorios) {
        return Map.of("type", "object", "properties", propriedades, "required", obrigatorios, "additionalProperties", false);
    }
    private Map<String,Object> ferramenta(String nome, String descricao) {
        return Map.of("type", "function", "function", Map.of("name", nome, "description", descricao,
            "parameters", Map.of("type", "object", "properties", Map.of(), "additionalProperties", false)));
    }
}
