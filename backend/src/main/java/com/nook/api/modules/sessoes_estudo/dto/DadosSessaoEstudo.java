package com.nook.api.modules.sessoes_estudo.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class DadosSessaoEstudo {
    private DadosSessaoEstudo() {}
    public record EntradaResposta(UUID cartaoId,UUID questaoId,UUID alternativaSelecionadaId,Boolean sabiaResposta,boolean correta,String observacao) {}
    public record EntradaSessao(@NotBlank @Pattern(regexp="flashcards|quiz") String tipo,UUID baralhoId,UUID questionarioId,
        @NotEmpty @Size(max=200) List<@Valid EntradaResposta> respostas) {}
    public record Resposta(UUID id,UUID cartaoId,UUID questaoId,UUID alternativaSelecionadaId,Boolean sabiaResposta,boolean correta,int ordem,String observacao) {}
    public record Sessao(UUID id,String tipo,UUID baralhoId,UUID questionarioId,int pontuacao,int totalItens,Instant iniciadoEm,Instant concluidoEm,List<Resposta> respostas) {}
}
