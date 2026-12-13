import type { SeedTask } from './seed-content-types';
import { q, task } from './seed-inteli-helpers';

export const combinatoriaTasks: SeedTask[] = [
  task({
    id: 'contagem',
    title: 'Princípio da contagem',
    topic: 'Análise combinatória',
    xp: 45,
    reading: [
      'Princípio multiplicativo: se uma escolha tem m opções e a seguinte tem n, o total é m × n.',
      'Se a ordem importa, é arranjo; se não importa, é combinação: C(n, k) = n! / (k! (n − k)!). Em anagramas com letras repetidas, divida pelo fatorial de cada repetição.',
    ],
    questions: [
      q(
        'Um cofre digital usa senhas de 4 dígitos (0 a 9), todos diferentes entre si. Quantas senhas são possíveis?',
        ['40', '210', '5.040', '6.561', '10.000'],
        2,
        '10 × 9 × 8 × 7 = 5.040.',
      ),
      q(
        'Entre 7 voluntários, serão escolhidos 3 para organizar um hackathon, sem cargos diferentes entre eles. De quantas formas a escolha pode ser feita?',
        ['21', '35', '42', '210', '343'],
        1,
        'A ordem não importa: C(7, 3) = 35.',
      ),
      q(
        'Quantos anagramas tem a palavra DADOS?',
        ['24', '30', '60', '120', '240'],
        2,
        'São 5 letras com o D repetido duas vezes: 5! / 2! = 60.',
      ),
    ],
  }),
  task({
    id: 'probabilidade-e-estatistica',
    title: 'Probabilidade e estatística',
    topic: 'Probabilidade',
    xp: 50,
    mentored: true,
    reading: [
      'Probabilidade = casos favoráveis / casos possíveis. Para eventos independentes acontecerem juntos, multiplique as probabilidades.',
      'A média é sensível a valores extremos; a mediana (valor do meio dos dados ordenados) representa melhor o "típico" quando há um valor atípico.',
    ],
    questions: [
      q(
        'Um data center tem 20 servidores, dos quais 3 estão com falha. Escolhendo um servidor ao acaso, qual a probabilidade de ele estar com falha?',
        ['3%', '15%', '17%', '20%', '85%'],
        1,
        '3 / 20 = 0,15 = 15%.',
      ),
      q(
        'Dois testes automáticos independentes passam com probabilidades 0,9 e 0,7. Qual a probabilidade de os dois passarem?',
        ['0,16', '0,63', '0,70', '0,80', '1,60'],
        1,
        'Eventos independentes: 0,9 × 0,7 = 0,63.',
      ),
      q(
        'As latências de cinco servidores foram 20, 25, 25, 30 e 100 ms. Qual medida representa melhor a latência típica e qual é o seu valor?',
        ['Média, 40 ms', 'Mediana, 25 ms', 'Moda, 30 ms', 'Média, 25 ms', 'Mediana, 30 ms'],
        1,
        'A média (40 ms) é puxada pelo valor atípico de 100. A mediana, 25 ms, representa melhor.',
      ),
    ],
  }),
];

export const sequenciasTasks: SeedTask[] = [
  task({
    id: 'progressoes',
    title: 'PA e PG',
    topic: 'Sequências',
    xp: 45,
    reading: [
      'Na PA, soma-se a mesma razão: aₙ = a₁ + (n − 1) r, e a soma dos n primeiros termos é (a₁ + aₙ) n / 2.',
      'Na PG, multiplica-se pela mesma razão: aₙ = a₁ × qⁿ⁻¹.',
    ],
    questions: [
      q(
        'O backlog de um time teve 5, 9, 13, 17... tarefas nas primeiras sprints, sempre com o mesmo aumento. Quantas tarefas terá a 10ª sprint?',
        ['36', '41', '45', '49', '50'],
        1,
        'PA com a₁ = 5 e r = 4: a₁₀ = 5 + 9 × 4 = 41.',
      ),
      q(
        'Na mesma situação, quantas tarefas o time fez somando as 10 primeiras sprints?',
        ['205', '230', '410', '460', '500'],
        1,
        'S₁₀ = (5 + 41) × 10 / 2 = 230.',
      ),
      q(
        'Um perfil teve 200, 300 e 450 novos seguidores nas três primeiras semanas, mantendo o mesmo fator de crescimento. Quantos novos seguidores terá na 5ª semana?',
        ['675', '900', '1.012,5', '1.200', '1.518,75'],
        2,
        'PG de razão 1,5: 200 × 1,5⁴ = 200 × 5,0625 = 1.012,5.',
      ),
    ],
  }),
  task({
    id: 'conjuntos-e-sistemas',
    title: 'Conjuntos e sistemas lineares',
    topic: 'Álgebra',
    xp: 50,
    reading: [
      'Para dois conjuntos: n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Desenhar o diagrama de Venn começando pela interseção evita contar alguém duas vezes.',
      'Em um sistema linear, monte uma equação por informação do enunciado e resolva por substituição ou soma.',
    ],
    questions: [
      q(
        'Numa turma de 100 candidatos, 60 já programaram em Python, 45 em JavaScript e 20 nas duas linguagens. Quantos nunca programaram em nenhuma das duas?',
        ['5', '15', '20', '35', '85'],
        1,
        'n(P ∪ J) = 60 + 45 − 20 = 85. Logo, 100 − 85 = 15.',
      ),
      q(
        'Um hackathon tem 10 equipes, umas com 3 e outras com 4 pessoas, somando 34 participantes. Quantas equipes têm 4 pessoas?',
        ['3', '4', '5', '6', '7'],
        1,
        'x + y = 10 e 3x + 4y = 34. Substituindo, y = 4 equipes de 4 pessoas.',
      ),
      q(
        'Na cantina, 2 cafés e 3 pães de queijo custam R$ 19,00, e 1 café e 2 pães de queijo custam R$ 11,00. Quanto custa um café?',
        ['R$ 3,00', 'R$ 4,00', 'R$ 5,00', 'R$ 6,00', 'R$ 7,00'],
        2,
        'Da segunda equação, c = 11 − 2p. Substituindo: 22 − 4p + 3p = 19, então p = 3 e c = 5.',
      ),
    ],
  }),
];
