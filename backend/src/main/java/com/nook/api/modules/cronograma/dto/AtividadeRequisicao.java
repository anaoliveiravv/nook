package com.nook.api.modules.cronograma.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public record AtividadeRequisicao(
    @NotBlank @Size(max = 120) String titulo,
    @Size(max = 80) String tituloCurto,
    @NotNull LocalDate data,
    @Positive Integer minutos,
    UUID materiaId,
    @Size(max = 60) String materiaNome,
    @Pattern(regexp = "mint|cream|pink") String cor,
    Boolean concluida
) {}
