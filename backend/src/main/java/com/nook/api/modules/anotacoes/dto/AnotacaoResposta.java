package com.nook.api.modules.anotacoes.dto;

import java.time.Instant;
import java.util.UUID;

public record AnotacaoResposta(UUID id, UUID materiaId, String titulo, String conteudo, boolean salvo, Instant criadoEm, Instant atualizadoEm) {}
