# Backend do Nook

API REST em Java e Spring Boot, organizada por módulos de funcionalidade. Em `src/main/java/com/nook/api/modules`, cada módulo agrupa suas pastas `controller`, `dto`, `repository` e `service` quando necessárias. O acesso a dados usa JDBC; alguns módulos ainda fazem consultas diretamente no serviço e podem ser separados em repositórios em uma próxima etapa.

## PostgreSQL

A API conecta ao PostgreSQL local em `localhost:5432`, banco `nook`, usuário `postgres`. Credenciais e URL podem ser configuradas com `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`. O esquema direto, sem Flyway, está em `database/esquema.sql`.

## Rotas

- Saúde: `GET /api/saude`
- Matérias: `GET/POST /api/materias`, `GET/PUT/DELETE /api/materias/{id}`
- Anotações: `GET/POST /api/anotacoes`, `GET/PUT/DELETE /api/anotacoes/{id}`; filtro `?materiaId={uuid}`
- Atividades: `GET/POST /api/atividades`, `GET/PUT/DELETE /api/atividades/{id}`, `PATCH /api/atividades/{id}/conclusao`; período `?de=AAAA-MM-DD&ate=AAAA-MM-DD`
- Baralhos/cartões: `GET/POST /api/baralhos`, `GET/PUT/DELETE /api/baralhos/{id}`, `PUT /api/baralhos/cartoes/{cartaoId}/salvo?salvo=true|false`
- Questionários: `GET/POST /api/questionarios`, `GET/PUT/DELETE /api/questionarios/{id}`
- Sessões: `GET/POST /api/sessoes-estudo`, `GET /api/sessoes-estudo/{id}`

Rotas, campos JSON, entidades, pacotes e tabelas estão em português. A aplicação ainda não possui autenticação.
