package com.nook.api.modules.cronograma.service;

import com.nook.api.modules.cronograma.dto.AtividadeRequisicao;
import com.nook.api.modules.cronograma.dto.AtividadeResposta;
import com.nook.api.modules.cronograma.repository.AtividadeRepositorio;
import com.nook.api.modules.materias.service.MateriaService;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AtividadeService {
    private final AtividadeRepositorio repository;
    private final MateriaService subjects;
    public AtividadeService(AtividadeRepositorio repository, MateriaService subjects) { this.repository = repository; this.subjects = subjects; }
    public List<AtividadeResposta> list(LocalDate from, LocalDate to) {
        if ((from == null) != (to == null)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe as duas datas: from e to");
        if (from != null && to.isBefore(from)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A data final deve ser igual ou posterior à inicial");
        return repository.findAll(from, to);
    }
    public AtividadeResposta get(UUID id) { return repository.findById(id).orElseThrow(this::missing); }
    public AtividadeResposta create(AtividadeRequisicao request) { validateSubject(request.materiaId()); return repository.insert(request, cor(request.cor())); }
    public AtividadeResposta update(UUID id, AtividadeRequisicao request) {
        get(id);
        validateSubject(request.materiaId());
        return repository.update(id, request, cor(request.cor())).orElseThrow(this::missing);
    }
    public AtividadeResposta setDone(UUID id, boolean concluida) { return repository.setDone(id, concluida).orElseThrow(this::missing); }
    public void delete(UUID id) { if (!repository.delete(id)) throw missing(); }
    private void validateSubject(UUID id) { if (id != null) subjects.get(id); }
    private String cor(String cor) { return cor == null ? "mint" : cor; }
    private ResponseStatusException missing() { return new ResponseStatusException(HttpStatus.NOT_FOUND, "Atividade não encontrada"); }
}
