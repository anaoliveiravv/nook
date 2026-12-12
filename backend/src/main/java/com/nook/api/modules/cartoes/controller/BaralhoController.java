package com.nook.api.modules.cartoes.controller;

import com.nook.api.modules.cartoes.dto.DadosBaralho.*;
import com.nook.api.modules.cartoes.service.BaralhoService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/baralhos")
public class BaralhoController {
    private final BaralhoService service;
    public BaralhoController(BaralhoService service){this.service=service;}
    @GetMapping public List<Baralho> list(){return service.list();}
    @GetMapping("/{id}") public Baralho get(@PathVariable UUID id){return service.get(id);}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public Baralho create(@Valid @RequestBody EntradaBaralho input){return service.create(input);}
    @PutMapping("/{id}") public Baralho update(@PathVariable UUID id,@Valid @RequestBody EntradaBaralho input){return service.update(id,input);}
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id){service.delete(id);}
    @PutMapping("/cards/{cardId}/salvo") public Map<String,Boolean> save(@PathVariable UUID cardId,@RequestParam boolean salvo){return Map.of("salvo",service.setSaved(cardId,salvo));}
}
