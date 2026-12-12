package com.nook.api.modules.materias.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MateriaRequisicao(@NotBlank @Size(max = 100) String nome, @Size(max = 500) String descricao) {}
