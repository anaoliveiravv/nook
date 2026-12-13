package com.nook.api.modules.cronograma.dto;

import java.time.LocalDate;
import java.time.LocalDate;

public record AtividadeResposta(Long id, Long materiaId, String materia, String titulo, String tituloCurto,
    LocalDate data, Integer minutos, String cor, boolean concluida, LocalDate criadoEm, LocalDate atualizadoEm) {}
