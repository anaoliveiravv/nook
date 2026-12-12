package com.nook.api.modules.cronograma.repository;

import com.nook.api.modules.cronograma.dto.AtividadeResposta;
import com.nook.api.modules.cronograma.dto.AtividadeRequisicao;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class AtividadeRepositorio {
    private final JdbcTemplate jdbc;
    private final RowMapper<AtividadeResposta> mapper = this::map;
    public AtividadeRepositorio(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    private String select() { return "SELECT id, materia_id, materia_nome, titulo, titulo_curto, data_atividade, minutos, cor, concluida, criado_em, atualizado_em FROM atividades_estudo "; }
    public List<AtividadeResposta> findAll(LocalDate from, LocalDate to) {
        if (from == null && to == null) return jdbc.query(select() + "ORDER BY data_atividade, criado_em", mapper);
        return jdbc.query(select() + "WHERE data_atividade BETWEEN ? AND ? ORDER BY data_atividade, criado_em", mapper, from, to);
    }
    public Optional<AtividadeResposta> findById(UUID id) { return jdbc.query(select() + "WHERE id = ?", mapper, id).stream().findFirst(); }
    public AtividadeResposta insert(AtividadeRequisicao request, String cor) {
        return jdbc.queryForObject("""
            INSERT INTO atividades_estudo(titulo, titulo_curto, data_atividade, minutos, materia_id, materia_nome, cor, concluida)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            RETURNING id, materia_id, materia_nome, titulo, titulo_curto, data_atividade, minutos, cor, concluida, criado_em, atualizado_em
            """, mapper, request.titulo().trim(), request.tituloCurto(), request.data(), request.minutos(),
            request.materiaId(), request.materiaNome(), cor, Boolean.TRUE.equals(request.concluida()));
    }
    public Optional<AtividadeResposta> update(UUID id, AtividadeRequisicao request, String cor) {
        return jdbc.query("""
            UPDATE atividades_estudo SET titulo=?, titulo_curto=?, data_atividade=?, minutos=?, materia_id=?, materia_nome=?, cor=?, concluida=?, atualizado_em=now()
            WHERE id=? RETURNING id, materia_id, materia_nome, titulo, titulo_curto, data_atividade, minutos, cor, concluida, criado_em, atualizado_em
            """, mapper, request.titulo().trim(), request.tituloCurto(), request.data(), request.minutos(), request.materiaId(), request.materiaNome(), cor, Boolean.TRUE.equals(request.concluida()), id).stream().findFirst();
    }
    public Optional<AtividadeResposta> setDone(UUID id, boolean concluida) {
        return jdbc.query("UPDATE atividades_estudo SET concluida=?, atualizado_em=now() WHERE id=? RETURNING id, materia_id, materia_nome, titulo, titulo_curto, data_atividade, minutos, cor, concluida, criado_em, atualizado_em", mapper, concluida, id).stream().findFirst();
    }
    public boolean delete(UUID id) { return jdbc.update("DELETE FROM atividades_estudo WHERE id=?", id) > 0; }
    private AtividadeResposta map(ResultSet rs, int row) throws SQLException {
        return new AtividadeResposta(rs.getObject("id", UUID.class), rs.getObject("materia_id", UUID.class), rs.getString("materia_nome"),
            rs.getString("titulo"), rs.getString("titulo_curto"), rs.getObject("data_atividade", LocalDate.class),
            (Integer) rs.getObject("minutos"), rs.getString("cor"), rs.getBoolean("concluida"),
            rs.getTimestamp("criado_em").toInstant(), rs.getTimestamp("atualizado_em").toInstant());
    }
}
