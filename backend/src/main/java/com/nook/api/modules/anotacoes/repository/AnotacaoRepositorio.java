package com.nook.api.modules.anotacoes.repository;

import com.nook.api.modules.anotacoes.dto.AnotacaoResposta;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class AnotacaoRepositorio {
    private final JdbcTemplate jdbc;
    private final RowMapper<AnotacaoResposta> mapper = this::map;
    public AnotacaoRepositorio(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public List<AnotacaoResposta> findAll(UUID materiaId) {
        String sql = "SELECT id, materia_id, titulo, conteudo, salvo, criado_em, atualizado_em FROM anotacoes " +
            (materiaId == null ? "ORDER BY atualizado_em DESC" : "WHERE materia_id = ? ORDER BY atualizado_em DESC");
        return materiaId == null ? jdbc.query(sql, mapper) : jdbc.query(sql, mapper, materiaId);
    }
    public Optional<AnotacaoResposta> findById(UUID id) {
        return jdbc.query("SELECT id, materia_id, titulo, conteudo, salvo, criado_em, atualizado_em FROM anotacoes WHERE id = ?", mapper, id).stream().findFirst();
    }
    public AnotacaoResposta insert(UUID materiaId, String titulo, String conteudo, boolean salvo) {
        return jdbc.queryForObject("""
            INSERT INTO anotacoes(materia_id, titulo, conteudo, salvo) VALUES (?, ?, ?, ?)
            RETURNING id, materia_id, titulo, conteudo, salvo, criado_em, atualizado_em
            """, mapper, materiaId, titulo, conteudo, salvo);
    }
    public Optional<AnotacaoResposta> update(UUID id, UUID materiaId, String titulo, String conteudo, boolean salvo) {
        return jdbc.query("""
            UPDATE anotacoes SET materia_id = ?, titulo = ?, conteudo = ?, salvo = ?, atualizado_em = now() WHERE id = ?
            RETURNING id, materia_id, titulo, conteudo, salvo, criado_em, atualizado_em
            """, mapper, materiaId, titulo, conteudo, salvo, id).stream().findFirst();
    }
    public boolean delete(UUID id) { return jdbc.update("DELETE FROM anotacoes WHERE id = ?", id) > 0; }
    private AnotacaoResposta map(ResultSet rs, int row) throws SQLException {
        return new AnotacaoResposta(rs.getObject("id", UUID.class), rs.getObject("materia_id", UUID.class), rs.getString("titulo"),
            rs.getString("conteudo"), rs.getBoolean("salvo"), rs.getTimestamp("criado_em").toInstant(), rs.getTimestamp("atualizado_em").toInstant());
    }
}
