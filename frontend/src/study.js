export const tasks = [
  { title: 'Revisar Machine Learning', minutes: 25 },
  { title: 'Terminar anotações de Redes', minutes: 15 },
  { title: 'Fazer quiz de Biologia', minutes: 10 },
];

export const week = [
  ['Segunda-feira', 'estudado'], ['Terça-feira', 'estudado'], ['Quarta-feira', 'estudado'],
  ['Quinta-feira', 'pendente'], ['Sexta-feira', 'pendente'],
  ['Sábado', 'pendente'], ['Domingo', 'descanso'],
];

export const topics = {
  'IA Generativa': 'Um modelo de linguagem prevê o próximo token usando o contexto. Para estudar, compare prompts e confira as respostas com fontes confiáveis.',
  Inglês: 'Use since para indicar quando algo começou e for para dizer quanto tempo durou. Exemplo: I have studied since Monday e I have studied for two hours.',

  'Machine Learning': 'Na aprendizagem supervisionada, usamos exemplos rotulados para aprender a prever a resposta de novos dados. Um conjunto de teste ajuda a medir se o modelo generaliza.',
  Ecologia: 'Em uma cadeia alimentar, os produtores transformam energia solar em matéria orgânica. Essa energia passa aos consumidores em cada nível trófico.',
  Astronomia: 'Um ano-luz é uma medida de distância. Equivale ao caminho percorrido pela luz durante um ano.',
  Redes: 'O DNS traduz nomes de domínio em endereços IP. O TCP organiza a entrega dos dados e retransmite pacotes perdidos.',
  Biologia: 'As mitocôndrias produzem grande parte do ATP da célula pela respiração celular.',
};

export const flashcards = [
  ['O que é aprendizado supervisionado?', 'Aprendizado a partir de exemplos rotulados para fazer previsões em novos dados.'],
  ['Para que serve um conjunto de teste?', 'Para estimar como o modelo se comporta em dados que não viu no treinamento.'],
  ['O que é overfitting?', 'É quando um modelo se ajusta demais aos dados de treino e perde a capacidade de generalizar para novos exemplos.'],
  ['O que é um nível trófico?', 'A posição de um organismo na cadeia alimentar.'],
  ['O que mede um ano-luz?', 'Distância. É o caminho percorrido pela luz em um ano.'],
  ['Qual é a função do DNS?', topics.Redes.split(' O TCP')[0]],
  ['Qual é a função das mitocôndrias?', topics.Biologia],
  ['Por que os decompositores são importantes?', 'Eles devolvem nutrientes ao ambiente ao degradar matéria orgânica.'],
  ['O que é um token para um modelo de linguagem?', 'Uma unidade de texto. Pode ser uma palavra inteira, parte de uma palavra ou um sinal de pontuação.'],
  ['O que é a zona habitável de uma estrela?', 'É a faixa de distâncias onde um planeta com condições adequadas poderia ter água líquida na superfície.'],
  ['Complete: I have studied English ___ two years.', 'For. Use for com uma duração.'],
  ['Como se diz “desde segunda-feira” em inglês?', 'Since Monday. Use since para indicar o começo de um período.'],
];

export const questions = [
  ['IA Generativa', 'O que um modelo de linguagem prevê a cada etapa da geração?', ['O próximo token', 'O tamanho do arquivo', 'A identidade do autor'], 0],
  ['Inglês', 'Complete: She has worked here ___ 2022.', ['for', 'since', 'during'], 1],
  ['Astronomia', 'Em qual unidade podemos expressar a distância entre estrelas?', ['Ano-luz', 'Segundo', 'Kelvin'], 0],

  ['Redes', 'Qual protocolo é responsável por garantir a entrega confiável dos dados na internet?', ['UDP', 'HTTP', 'TCP', 'IP'], 2],
  ['Biologia', 'Qual estrutura produz grande parte do ATP da célula?', ['Mitocôndria', 'Ribossomo', 'Núcleo'], 0],
  ['Astronomia', 'O que mede um ano-luz?', ['Tempo', 'Energia', 'Distância'], 2],
  ['Ecologia', 'Quem inicia uma cadeia alimentar?', ['Consumidores', 'Produtores', 'Decompositores'], 1],
  ['Machine Learning', 'O que distingue o aprendizado supervisionado?', ['Usa exemplos rotulados', 'Dispensa dados', 'Usa apenas imagens'], 0],
];

const mathTopics = [
  ['Funções', 10, (n) => [`Se f(x) = 2x + 3, quanto vale f(${n})?`, 2 * n + 3]],
  ['Progressões', 8, (n) => [`Qual é o ${n}º termo da progressão 2, 5, 8, …?`, 3 * n - 1]],
  ['Geometria Plana', 12, (n) => [`Qual é a área de um retângulo de lados ${n} cm e 5 cm, em cm²?`, n * 5]],
  ['Trigonometria', 10, (n) => [`Um cateto mede ${n} cm e a hipotenusa mede ${n * 2} cm. Qual é o seno do ângulo oposto ao cateto, em porcentagem?`, 50]],
  ['Probabilidade', 10, (n) => [`Uma caixa tem ${n} bolas verdes e ${20 - n} rosas. Qual é a probabilidade percentual de tirar uma bola verde?`, n * 5]],
  ['Equações', 12, (n) => [`Qual é o valor de x na equação 3x + 2 = ${3 * n + 2}?`, n]],
];

export const mathQuizzes = mathTopics.map(([title, count, makeQuestion]) => ({
  id: title, title, subject: 'Matemática',
  items: Array.from({ length: count }, (_, index) => {
    const [prompt, answer] = makeQuestion(index + 1);
    const choices = [answer + 2, answer + 4, answer + 6];
    const correct = index % 4;
    choices.splice(correct, 0, answer);
    return [title, prompt, choices.map(String), correct];
  }),
}));
