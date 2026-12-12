package com.nook.api.modules.materias.controller;

import com.nook.api.modules.materias.dto.MateriaRequisicao;
import com.nook.api.modules.materias.dto.MateriaResposta;
import com.nook.api.modules.materias.service.MateriaService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/materias")
public class MateriaController {
    private final MateriaService service;
    public MateriaController(MateriaService service) { this.service = service; }
    @GetMapping public List<MateriaResposta> list() { return service.list(); }
    @GetMapping("/{id}") public MateriaResposta get(@PathVariable UUID id) { return service.get(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public MateriaResposta create(@Valid @RequestBody MateriaRequisicao request) { return service.create(request); }
    @PutMapping("/{id}") public MateriaResposta update(@PathVariable UUID id, @Valid @RequestBody MateriaRequisicao request) { return service.update(id, request); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) { service.delete(id); }
}
