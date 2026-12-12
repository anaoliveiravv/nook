package com.nook.api.modules.questionarios.controller;

import com.nook.api.modules.questionarios.dto.DadosQuestionario.*;
import com.nook.api.modules.questionarios.service.QuestionarioService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/questionarios")
public class QuestionarioController {
    private final QuestionarioService service; public QuestionarioController(QuestionarioService service){this.service=service;}
    @GetMapping public List<Questionario> list(){return service.list();}
    @GetMapping("/{id}") public Questionario get(@PathVariable UUID id){return service.get(id);}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public Questionario create(@Valid @RequestBody EntradaQuestionario input){return service.create(input);}
    @PutMapping("/{id}") public Questionario update(@PathVariable UUID id,@Valid @RequestBody EntradaQuestionario input){return service.update(id,input);}
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id){service.delete(id);}
}
