package com.nook.api.modules.cronograma.dto;

import java.time.LocalDate;
import java.time.Instant;
import java.util.UUID;

public record AtividadeResposta(UUID id, UUID materiaId, String materia, String titulo, String tituloCurto,
    LocalDate data, Integer minutos, String cor, boolean concluida, Instant criadoEm, Instant atualizadoEm) {}
