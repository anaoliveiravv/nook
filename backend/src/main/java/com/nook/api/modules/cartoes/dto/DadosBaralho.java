package com.nook.api.modules.cartoes.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public final class DadosBaralho {
    private DadosBaralho() {}
    public record EntradaCartao(@NotBlank @Size(max=240) String pergunta, @NotBlank @Size(max=400) String resposta) {}
    public record EntradaBaralho(@NotBlank @Size(max=80) String titulo, @NotBlank @Size(max=60) String materiaNome,
        Long materiaId, @NotEmpty @Size(max=200) List<@Valid EntradaCartao> itens) {}
    public record Cartao(Long id, String pergunta, String resposta, int ordem, boolean salvo) {}
    public record Baralho(Long id, Long materiaId, String titulo, String materiaNome, List<Cartao> itens,
        LocalDate criadoEm, LocalDate atualizadoEm) {}
}
