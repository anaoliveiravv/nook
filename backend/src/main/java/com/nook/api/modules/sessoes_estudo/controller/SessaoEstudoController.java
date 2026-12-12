package com.nook.api.modules.sessoes_estudo.controller;

import com.nook.api.modules.sessoes_estudo.dto.DadosSessaoEstudo.*;
import com.nook.api.modules.sessoes_estudo.service.SessaoEstudoService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/sessoes-estudo")
public class SessaoEstudoController {
    private final SessaoEstudoService service; public SessaoEstudoController(SessaoEstudoService service){this.service=service;}
    @GetMapping public List<Sessao> list(){return service.list();}
    @GetMapping("/{id}") public Sessao get(@PathVariable UUID id){return service.get(id);}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public Sessao create(@Valid @RequestBody EntradaSessao input){return service.create(input);}
}
