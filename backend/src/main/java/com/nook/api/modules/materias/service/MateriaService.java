package com.nook.api.modules.materias.service;

import com.nook.api.modules.materias.dto.MateriaRequisicao;
import com.nook.api.modules.materias.dto.MateriaResposta;
import com.nook.api.modules.materias.repository.MateriaRepositorio;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MateriaService {
    private final MateriaRepositorio repository;
    public MateriaService(MateriaRepositorio repository) { this.repository = repository; }
    public List<MateriaResposta> list() { return repository.findAll(); }
    public MateriaResposta get(UUID id) { return repository.findById(id).orElseThrow(() -> missing()); }
    public MateriaResposta create(MateriaRequisicao request) {
        String nome = request.nome().trim();
        if (repository.existsByName(nome)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma matéria com esse nome");
        return repository.insert(nome, request.descricao());
    }
    public MateriaResposta update(UUID id, MateriaRequisicao request) {
        get(id);
        String nome = request.nome().trim();
        if (repository.existsByName(nome) && !repository.findById(id).orElseThrow().nome().equalsIgnoreCase(nome))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma matéria com esse nome");
        return repository.update(id, nome, request.descricao()).orElseThrow(() -> missing());
    }
    public void delete(UUID id) { if (!repository.delete(id)) throw missing(); }
    private ResponseStatusException missing() { return new ResponseStatusException(HttpStatus.NOT_FOUND, "Matéria não encontrada"); }
}
