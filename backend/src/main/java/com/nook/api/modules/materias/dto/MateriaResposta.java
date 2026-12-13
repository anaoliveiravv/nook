package com.nook.api.modules.materias.dto;

import java.time.LocalDate;

public record MateriaResposta(Long id, String nome, String descricao, LocalDate criadoEm, LocalDate atualizadoEm) {}
