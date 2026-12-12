package com.nook.api.modules.materias.dto;

import java.time.Instant;
import java.util.UUID;

public record MateriaResposta(UUID id, String nome, String descricao, Instant criadoEm, Instant atualizadoEm) {}
