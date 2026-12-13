package com.nook.api.modules.questionarios.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

public final class DadosQuestionario {
    private DadosQuestionario() {}
    public record EntradaAlternativa(@NotBlank @Size(max=400) String rotulo, boolean correta) {}
    public record EntradaQuestao(@NotBlank @Size(max=240) String pergunta, String explicacao,
        @NotEmpty @Size(min=2,max=8) List<@Valid EntradaAlternativa> alternativas) {}
    public record EntradaQuestionario(@NotBlank @Size(max=80) String titulo, @NotBlank @Size(max=60) String materiaNome,
        Long materiaId, @NotEmpty @Size(max=200) List<@Valid EntradaQuestao> itens) {}
    public record Alternativa(Long id,String rotulo,int ordem,boolean correta) {}
    public record Questao(Long id,String pergunta,String explicacao,int ordem,List<Alternativa> alternativas) {}
    public record Questionario(Long id,Long materiaId,String titulo,String materiaNome,List<Questao> itens,LocalDate criadoEm,LocalDate atualizadoEm) {}
}
