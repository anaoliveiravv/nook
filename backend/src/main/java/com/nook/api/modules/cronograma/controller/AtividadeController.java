package com.nook.api.modules.cronograma.controller;

import com.nook.api.modules.cronograma.dto.ConclusaoAtividadeRequisicao;
import com.nook.api.modules.cronograma.dto.AtividadeRequisicao;
import com.nook.api.modules.cronograma.dto.AtividadeResposta;
import com.nook.api.modules.cronograma.service.AtividadeService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/atividades")
public class AtividadeController {
    private final AtividadeService service;
    public AtividadeController(AtividadeService service) { this.service = service; }
    @GetMapping public List<AtividadeResposta> list(@RequestParam(required = false) LocalDate de, @RequestParam(required = false) LocalDate ate) { return service.list(de, ate); }
    @GetMapping("/{id}") public AtividadeResposta get(@PathVariable UUID id) { return service.get(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public AtividadeResposta create(@Valid @RequestBody AtividadeRequisicao request) { return service.create(request); }
    @PutMapping("/{id}") public AtividadeResposta update(@PathVariable UUID id, @Valid @RequestBody AtividadeRequisicao request) { return service.update(id, request); }
    @PatchMapping("/{id}/conclusao") public AtividadeResposta complete(@PathVariable UUID id, @Valid @RequestBody ConclusaoAtividadeRequisicao request) { return service.setDone(id, request.concluida()); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) { service.delete(id); }
}
