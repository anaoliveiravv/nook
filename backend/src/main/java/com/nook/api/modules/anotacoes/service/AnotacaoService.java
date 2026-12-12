package com.nook.api.modules.anotacoes.service;

import com.nook.api.modules.anotacoes.dto.AnotacaoRequisicao;
import com.nook.api.modules.anotacoes.dto.AnotacaoResposta;
import com.nook.api.modules.anotacoes.repository.AnotacaoRepositorio;
import com.nook.api.modules.materias.service.MateriaService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AnotacaoService {
    private final AnotacaoRepositorio repository;
    private final MateriaService subjects;
    public AnotacaoService(AnotacaoRepositorio repository, MateriaService subjects) { this.repository = repository; this.subjects = subjects; }
    public List<AnotacaoResposta> list(UUID materiaId) { return repository.findAll(materiaId); }
    public AnotacaoResposta get(UUID id) { return repository.findById(id).orElseThrow(this::missing); }
    public AnotacaoResposta create(AnotacaoRequisicao request) {
        validateSubject(request.materiaId());
        return repository.insert(request.materiaId(), request.titulo().trim(), value(request.conteudo()), Boolean.TRUE.equals(request.salvo()));
    }
    public AnotacaoResposta update(UUID id, AnotacaoRequisicao request) {
        get(id);
        validateSubject(request.materiaId());
        return repository.update(id, request.materiaId(), request.titulo().trim(), value(request.conteudo()), Boolean.TRUE.equals(request.salvo())).orElseThrow(this::missing);
    }
    public void delete(UUID id) { if (!repository.delete(id)) throw missing(); }
    private void validateSubject(UUID id) { if (id != null) subjects.get(id); }
    private String value(String conteudo) { return conteudo == null ? "" : conteudo; }
    private ResponseStatusException missing() { return new ResponseStatusException(HttpStatus.NOT_FOUND, "Anotação não encontrada"); }
}
