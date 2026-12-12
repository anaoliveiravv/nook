package com.nook.api.modules.cartoes.service;

import com.nook.api.modules.cartoes.dto.DadosBaralho.*;
import com.nook.api.modules.materias.service.MateriaService;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BaralhoService {
    private final JdbcTemplate db;
    private final MateriaService subjects;
    private final RowMapper<Baralho> deckMapper = (r,n) -> new Baralho(r.getObject("id", UUID.class), r.getObject("materia_id", UUID.class), r.getString("titulo"), r.getString("materia_nome"), List.of(), r.getTimestamp("criado_em").toInstant(), r.getTimestamp("atualizado_em").toInstant());
    public BaralhoService(JdbcTemplate db, MateriaService subjects) { this.db=db; this.subjects=subjects; }
    public List<Baralho> list() { return db.query("SELECT * FROM baralhos_flashcards WHERE NOT oculto ORDER BY titulo", deckMapper).stream().map(d -> withCards(d.id())).toList(); }
    public Baralho get(UUID id) { return withCards(id); }
    @Transactional public Baralho create(EntradaBaralho in) {
        checkSubject(in.materiaId());
        UUID id=db.queryForObject("INSERT INTO baralhos_flashcards(materia_id,titulo,materia_nome) VALUES(?,?,?) RETURNING id", UUID.class,in.materiaId(),in.titulo().trim(),in.materiaNome().trim());
        saveCards(id,in.itens()); return withCards(id);
    }
    @Transactional public Baralho update(UUID id, EntradaBaralho in) {
        checkSubject(in.materiaId());
        int changed=db.update("UPDATE baralhos_flashcards SET materia_id=?,titulo=?,materia_nome=?,atualizado_em=now() WHERE id=?",in.materiaId(),in.titulo().trim(),in.materiaNome().trim(),id);
        if(changed==0) throw missing();
        db.update("DELETE FROM flashcards WHERE baralho_id=?",id); saveCards(id,in.itens()); return withCards(id);
    }
    @Transactional public void delete(UUID id) { if(db.update("DELETE FROM baralhos_flashcards WHERE id=?",id)==0) throw missing(); }
    public boolean setSaved(UUID cardId, boolean salvo) {
        if(db.queryForObject("SELECT EXISTS(SELECT 1 FROM flashcards WHERE id=?)",Boolean.class,cardId)!=Boolean.TRUE) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Flashcard não encontrado");
        if(salvo) db.update("INSERT INTO flashcards_salvos(cartao_id) VALUES (?) ON CONFLICT DO NOTHING",cardId); else db.update("DELETE FROM flashcards_salvos WHERE cartao_id=?",cardId);
        return salvo;
    }
    private Baralho withCards(UUID id) {
        Baralho d=db.query("SELECT * FROM baralhos_flashcards WHERE id=?",deckMapper,id).stream().findFirst().orElseThrow(this::missing);
        List<Cartao> cards=db.query("SELECT c.id,c.pergunta,c.resposta,c.ordem,(s.id IS NOT NULL) AS salvo FROM flashcards c LEFT JOIN flashcards_salvos s ON s.cartao_id=c.id WHERE c.baralho_id=? ORDER BY c.ordem",(r,n)->new Cartao(r.getObject("id",UUID.class),r.getString("pergunta"),r.getString("resposta"),r.getInt("ordem"),r.getBoolean("salvo")),id);
        return new Baralho(d.id(),d.materiaId(),d.titulo(),d.materiaNome(),cards,d.criadoEm(),d.atualizadoEm());
    }
    private void saveCards(UUID id,List<EntradaCartao> cards) { for(int i=0;i<cards.size();i++){var c=cards.get(i);db.update("INSERT INTO flashcards(baralho_id,pergunta,resposta,ordem) VALUES(?,?,?,?)",id,c.pergunta().trim(),c.resposta().trim(),i);} }
    private void checkSubject(UUID id){if(id!=null)subjects.get(id);}
    private ResponseStatusException missing(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Baralho não encontrado");}
}
