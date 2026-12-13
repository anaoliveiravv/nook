package com.nook.api.modules.anotacoes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AnotacaoRequisicao(@NotBlank @Size(max = 160) String titulo, String conteudo, Long materiaId, Boolean salvo) {}
