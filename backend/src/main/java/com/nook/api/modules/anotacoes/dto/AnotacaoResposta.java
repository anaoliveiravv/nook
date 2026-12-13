package com.nook.api.modules.anotacoes.dto;

import java.time.LocalDate;

public record AnotacaoResposta(Long id, Long materiaId, String titulo, String conteudo, boolean salvo, LocalDate criadoEm, LocalDate atualizadoEm) {}
