package com.nook.api.modules.materias.repository;

import com.nook.api.modules.materias.dto.MateriaResposta;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class MateriaRepositorio {
    private final JdbcTemplate jdbc;
    private final RowMapper<MateriaResposta> mapper = this::map;
    public MateriaRepositorio(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<MateriaResposta> findAll() {
        return jdbc.query("SELECT id, nome, descricao, criado_em, atualizado_em FROM materias ORDER BY nome", mapper);
    }
    public Optional<MateriaResposta> findById(UUID id) {
        return jdbc.query("SELECT id, nome, descricao, criado_em, atualizado_em FROM materias WHERE id = ?", mapper, id).stream().findFirst();
    }
    public boolean existsByName(String nome) {
        Boolean found = jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM materias WHERE lower(nome) = lower(?))", Boolean.class, nome);
        return Boolean.TRUE.equals(found);
    }
    public MateriaResposta insert(String nome, String descricao) {
        return jdbc.queryForObject("""
            INSERT INTO materias(nome, descricao) VALUES (?, ?)
            RETURNING id, nome, descricao, criado_em, atualizado_em
            """, mapper, nome, descricao);
    }
    public Optional<MateriaResposta> update(UUID id, String nome, String descricao) {
        return jdbc.query("""
            UPDATE materias SET nome = ?, descricao = ?, atualizado_em = now() WHERE id = ?
            RETURNING id, nome, descricao, criado_em, atualizado_em
            """, mapper, nome, descricao, id).stream().findFirst();
    }
    public boolean delete(UUID id) { return jdbc.update("DELETE FROM materias WHERE id = ?", id) > 0; }
    private MateriaResposta map(ResultSet rs, int row) throws SQLException {
        return new MateriaResposta(rs.getObject("id", UUID.class), rs.getString("nome"), rs.getString("descricao"),
            rs.getTimestamp("criado_em").toInstant(), rs.getTimestamp("atualizado_em").toInstant());
    }
}
