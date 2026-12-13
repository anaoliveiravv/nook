async function requisicao(caminho, opcoes = {}) {
  const resposta = await fetch(`/api${caminho}`, {
    ...opcoes,
    headers: { 'Content-Type': 'application/json', ...opcoes.headers },
  });
  if (!resposta.ok) throw new Error(`Falha ao acessar ${caminho} (${resposta.status})`);
  return resposta.status === 204 ? null : resposta.json();
}

export const api = {
  listar: (recurso) => requisicao(`/${recurso}`),
  criar: (recurso, dados) => requisicao(`/${recurso}`, { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (recurso, id, dados) => requisicao(`/${recurso}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(dados) }),
  concluir: (id, concluida) => requisicao(`/atividades/${encodeURIComponent(id)}/conclusao`, { method: 'PATCH', body: JSON.stringify({ concluida }) }),
  excluir: (recurso, id) => requisicao(`/${recurso}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
