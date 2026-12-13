package com.nook.api.modules.sessoes_estudo.service;

import com.nook.api.modules.sessoes_estudo.dto.DadosSessaoEstudo.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SessaoEstudoService {
    private final JdbcTemplate db; public SessaoEstudoService(JdbcTemplate db){this.db=db;}
    public List<Sessao> list(){return db.query("SELECT id FROM sessoes_estudo ORDER BY iniciado_em DESC",(r,n)->r.getObject(1,Long.class)).stream().map(this::get).toList();}
    public Sessao get(Long id){Object[] s=db.query("SELECT id,tipo_sessao,baralho_id,questionario_id,pontuacao,total_itens,iniciado_em,concluido_em FROM sessoes_estudo WHERE id=?",(r,n)->new Object[]{r.getObject("id",Long.class),r.getString("tipo_sessao"),r.getObject("baralho_id",Long.class),r.getObject("questionario_id",Long.class),r.getInt("pontuacao"),r.getInt("total_itens"),r.getTimestamp("iniciado_em").toInstant(),r.getTimestamp("concluido_em")==null?null:r.getTimestamp("concluido_em").toInstant()},id).stream().findFirst().orElseThrow(this::missing);
        List<Resposta> respostas=db.query("SELECT a.id,a.cartao_id,a.questao_id,a.alternativa_selecionada_id,a.sabia_resposta,a.correta,a.ordem,o.text AS observacao FROM respostas_sessao a LEFT JOIN observacoes_revisao o ON o.resposta_sessao_id=a.id WHERE a.sessao_id=? ORDER BY a.ordem",(r,n)->new Resposta(r.getObject("id",Long.class),r.getObject("cartao_id",Long.class),r.getObject("questao_id",Long.class),r.getObject("alternativa_selecionada_id",Long.class),(Boolean)r.getObject("sabia_resposta"),r.getBoolean("correta"),r.getInt("ordem"),r.getString("observacao")),id);
        return new Sessao((Long)s[0],(String)s[1],(Long)s[2],(Long)s[3],(int)s[4],(int)s[5],(java.time.Instant)s[6],(java.time.Instant)s[7],respostas);}
    @Transactional public Sessao create(EntradaSessao in){boolean cards=in.tipo().equals("flashcards");if(cards!=(in.baralhoId()!=null)||cards==(in.questionarioId()!=null))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Informe baralhoId para flashcards ou questionarioId para quiz");
        String existsTable=cards?"baralhos_flashcards":"questionarios";Long contentId=cards?in.baralhoId():in.questionarioId();if(!Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM "+existsTable+" WHERE id=?)",Boolean.class,contentId)))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Conteúdo de estudo não encontrado");
        int pontuacao=(int)in.respostas().stream().filter(EntradaResposta::correta).count();Long id=db.queryForObject("INSERT INTO sessoes_estudo(tipo_sessao,baralho_id,questionario_id,pontuacao,total_itens,concluido_em) VALUES(?,?,?,?,?,now()) RETURNING id",Long.class,in.tipo(),in.baralhoId(),in.questionarioId(),pontuacao,in.respostas().size());
        for(int i=0;i<in.respostas().size();i++){EntradaResposta a=in.respostas().get(i);if(cards!=(a.cartaoId()!=null)||cards==(a.questaoId()!=null))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Tipo de resposta incompatível com a sessão");Long aid=db.queryForObject("INSERT INTO respostas_sessao(sessao_id,cartao_id,questao_id,alternativa_selecionada_id,sabia_resposta,correta,ordem) VALUES(?,?,?,?,?,?,?) RETURNING id",Long.class,id,a.cartaoId(),a.questaoId(),a.alternativaSelecionadaId(),a.sabiaResposta(),a.correta(),i);if(a.observacao()!=null&&!a.observacao().isBlank())db.update("INSERT INTO observacoes_revisao(resposta_sessao_id,text) VALUES(?,?)",aid,a.observacao().trim());}
        return get(id);}
    private ResponseStatusException missing(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"Sessão não encontrada");}
}
