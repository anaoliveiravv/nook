package com.nook.api.modules.sessoes_estudo.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public final class DadosSessaoEstudo {
    private DadosSessaoEstudo() {}
    public record EntradaResposta(Long cartaoId,Long questaoId,Long alternativaSelecionadaId,Boolean sabiaResposta,boolean correta,String observacao) {}
    public record EntradaSessao(@NotBlank @Pattern(regexp="flashcards|quiz") String tipo,Long baralhoId,Long questionarioId,
        @NotEmpty @Size(max=200) List<@Valid EntradaResposta> respostas) {}
    public record Resposta(Long id,Long cartaoId,Long questaoId,Long alternativaSelecionadaId,Boolean sabiaResposta,boolean correta,int ordem,String observacao) {}
    public record Sessao(Long id,String tipo,Long baralhoId,Long questionarioId,int pontuacao,int totalItens,Instant iniciadoEm,Instant concluidoEm,List<Resposta> respostas) {}
}
