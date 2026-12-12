package com.nook.api.modules.questionarios.service;

import com.nook.api.modules.questionarios.dto.DadosQuestionario.*;
import com.nook.api.modules.materias.service.MateriaService;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class QuestionarioService {
    private final JdbcTemplate db; private final MateriaService subjects;
    public QuestionarioService(JdbcTemplate db,MateriaService subjects){this.db=db;this.subjects=subjects;}
    public List<Questionario> list(){return db.query("SELECT id FROM questionarios WHERE NOT oculto ORDER BY titulo",(r,n)->r.getObject(1,UUID.class)).stream().map(this::get).toList();}
    public Questionario get(UUID id){var row=db.query("SELECT id,materia_id,titulo,materia_nome,criado_em,atualizado_em FROM questionarios WHERE id=?",(r,n)->new Object[]{r.getObject("id",UUID.class),r.getObject("materia_id",UUID.class),r.getString("titulo"),r.getString("materia_nome"),r.getTimestamp("criado_em").toInstant(),r.getTimestamp("atualizado_em").toInstant()},id).stream().findFirst().orElseThrow(this::missing);
        List<Questao> qs=db.query("SELECT id,pergunta,explicacao,ordem FROM questoes_quiz WHERE questionario_id=? ORDER BY ordem",(r,n)->new Questao(r.getObject("id",UUID.class),r.getString("pergunta"),r.getString("explicacao"),r.getInt("ordem"),db.query("SELECT id,rotulo,ordem,correta FROM alternativas_questao WHERE questao_id=? ORDER BY ordem",(o,k)->new Alternativa(o.getObject("id",UUID.class),o.getString("rotulo"),o.getInt("ordem"),o.getBoolean("correta")),r.getObject("id",UUID.class))),id);
        return new Questionario((UUID)row[0],(UUID)row[1],(String)row[2],(String)row[3],qs,(java.time.Instant)row[4],(java.time.Instant)row[5]);}
    @Transactional public Questionario create(EntradaQuestionario in){check(in);UUID id=db.queryForObject("INSERT INTO questionarios(materia_id,titulo,materia_nome) VALUES(?,?,?) RETURNING id",UUID.class,in.materiaId(),in.titulo().trim(),in.materiaNome().trim());save(id,in.itens());return get(id);}
    @Transactional public Questionario update(UUID id,EntradaQuestionario in){check(in);if(db.update("UPDATE questionarios SET materia_id=?,titulo=?,materia_nome=?,atualizado_em=now() WHERE id=?",in.materiaId(),in.titulo().trim(),in.materiaNome().trim(),id)==0)throw missing();db.update("DELETE FROM questoes_quiz WHERE questionario_id=?",id);save(id,in.itens());return get(id);}
    @Transactional public void delete(UUID id){if(db.update("DELETE FROM questionarios WHERE id=?",id)==0)throw missing();}
    private void save(UUID id,List<EntradaQuestao> qs){for(int i=0;i<qs.size();i++){var q=qs.get(i);long correta=q.alternativas().stream().filter(EntradaAlternativa::correta).count();if(correta!=1)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Cada questão deve ter exatamente uma alternativa correta");UUID qid=db.queryForObject("INSERT INTO questoes_quiz(questionario_id,pergunta,explicacao,ordem) VALUES(?,?,?,?) RETURNING id",UUID.class,id,q.pergunta().trim(),q.explicacao(),i);for(int j=0;j<q.alternativas().size();j++){var o=q.alternativas().get(j);db.update("INSERT INTO alternativas_questao(questao_id,rotulo,ordem,correta) VALUES(?,?,?,?)",qid,o.rotulo().trim(),j,o.correta());}}}
    private void check(EntradaQuestionario in){if(in.materiaId()!=null)subjects.get(in.materiaId());}
    private ResponseStatusException missing(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Questionario não encontrado");}
}
