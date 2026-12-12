package com.nook.api.modules.anotacoes.controller;

import com.nook.api.modules.anotacoes.dto.AnotacaoRequisicao;
import com.nook.api.modules.anotacoes.dto.AnotacaoResposta;
import com.nook.api.modules.anotacoes.service.AnotacaoService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/anotacoes")
public class AnotacaoController {
    private final AnotacaoService service;
    public AnotacaoController(AnotacaoService service) { this.service = service; }
    @GetMapping public List<AnotacaoResposta> list(@RequestParam(required = false) UUID materiaId) { return service.list(materiaId); }
    @GetMapping("/{id}") public AnotacaoResposta get(@PathVariable UUID id) { return service.get(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public AnotacaoResposta create(@Valid @RequestBody AnotacaoRequisicao request) { return service.create(request); }
    @PutMapping("/{id}") public AnotacaoResposta update(@PathVariable UUID id, @Valid @RequestBody AnotacaoRequisicao request) { return service.update(id, request); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) { service.delete(id); }
}
