import type { SeedTask } from './seed-content-types';
import { q, task } from './seed-inteli-helpers';

export const comunicacaoTasks: SeedTask[] = [
  task({
    id: 'falar-e-ouvir',
    title: 'Falar e ouvir em grupo',
    topic: 'Comunicação',
    xp: 35,
    reading: [
      'Na dinâmica, a comunicação vale até 30 pontos. A banca observa clareza, objetividade e escuta: você retoma a ideia do colega antes de discordar?',
      'Na apresentação individual de 2 minutos, diga quem você é, o que te traz ali e uma coisa que você faz bem. Ensaie para caber no tempo.',
    ],
    questions: [
      q(
        'Um colega propõe uma ideia que você acha fraca. Qual a melhor reação?',
        [
          'Ignorar e falar da sua ideia',
          'Dizer que a ideia está errada',
          'Retomar o ponto forte da ideia dele e propor um ajuste',
          'Ficar em silêncio para evitar conflito',
        ],
        2,
        'Mostra escuta e constrói em cima do grupo.',
      ),
      q(
        'Faltam 3 minutos para a apresentação final. O que priorizar?',
        [
          'Contar todo o debate em ordem',
          'A decisão do grupo e os dois ou três motivos principais',
          'Deixar uma pessoa só falar tudo',
          'Pedir mais tempo',
        ],
        1,
        'Objetividade: decisão primeiro, justificativa depois.',
      ),
      q(
        'Qual atitude conta como boa comunicação para a banca?',
        [
          'Falar o máximo de vezes possível',
          'Usar termos técnicos difíceis',
          'Explicar de forma clara e checar se o grupo entendeu',
          'Interromper para ganhar tempo',
        ],
        2,
        'Clareza e verificação de entendimento, não volume de fala.',
      ),
    ],
  }),
];

export const colaboracaoTasks: SeedTask[] = [
  task({
    id: 'cenario-2038',
    title: 'Dinâmica: Cenário 2038',
    topic: 'Colaboração',
    xp: 45,
    mentored: true,
    reading: [
      'Cenário: em 2038, uma equipe de pesquisadores faz um pouso de emergência. Todos sobrevivem, mas a comunicação com a base caiu. Restaram 12 itens: rádio via satélite (20% de bateria), caixa de ferramentas, comida para 3 dias, faca multifunção, kit de primeiros socorros, painel solar, corda, lanterna, purificador de água, mapa, cobertor térmico e GPS danificado.',
      'Tempos: apresentação individual (2 min), reflexão individual (3 min), debate em grupo (6 min) e apresentação final (3 min). O grupo precisa escolher os 5 itens mais importantes.',
      'Colaboração vale até 40 pontos: a banca quer ver você construir o consenso, não vencer o debate.',
    ],
    questions: [
      q(
        'Por que o painel solar pode subir na sua lista, mesmo fora do exemplo de resposta?',
        [
          'Porque é o item mais caro',
          'Porque recarrega o rádio, que tem só 20% de bateria',
          'Porque serve de abrigo',
          'Não pode, a resposta é fixa',
        ],
        1,
        'Ligar itens entre si é pensamento crítico. Há mais de uma lista defensável.',
      ),
      q(
        'O grupo travou entre dois itens. O que é mais colaborativo?',
        [
          'Votar sem discutir',
          'Insistir até os outros cederem',
          'Pedir um critério comum (sobrevivência imediata ou resgate) e decidir por ele',
          'Deixar a decisão para o último a falar',
        ],
        2,
        'Um critério comum transforma disputa em decisão compartilhada.',
      ),
      q(
        'Um colega não falou nada nos primeiros minutos. O que fazer?',
        [
          'Nada, é problema dele',
          'Convidá-lo a dar a opinião sobre um item específico',
          'Falar por ele',
          'Avisar a banca',
        ],
        1,
        'Incluir quem está quieto é um dos comportamentos mais valorizados.',
      ),
    ],
  }),
];

export const liderancaTasks: SeedTask[] = [
  task({
    id: 'lideranca-de-verdade',
    title: 'Liderança de verdade',
    topic: 'Liderança',
    xp: 40,
    reading: [
      'Um bom líder não é quem entrega o trabalho sozinho. É quem faz o time crescer e, com isso, entrega um bom trabalho.',
      'Pilares: servir ao grupo, escutar e incluir, organizar sem centralizar, desenvolver as pessoas e não precisar ser o protagonista. Pegar uma função (anotar, cronometrar) ajuda, mas não é liderança por si só.',
    ],
    questions: [
      q(
        'Qual comportamento é liderança na dinâmica?',
        [
          'Decidir tudo rápido para economizar tempo',
          'Sintetizar as ideias do grupo e propor um caminho',
          'Falar mais alto que os outros',
          'Cronometrar e não opinar',
        ],
        1,
        'Um bom líder não descarta ideias, ele as sintetiza.',
      ),
      q(
        'O time não entende uma parte técnica do desafio. O que um líder faz?',
        [
          'Resolve sozinho e entrega',
          'Explica rapidamente e chama todos para decidir juntos',
          'Muda de assunto',
          'Deixa o time errar sem ajudar',
        ],
        1,
        'Desenvolver o time vale mais do que a entrega individual.',
      ),
      q(
        'Assumir o papel de cronometrista garante pontos de liderança?',
        [
          'Sim, sempre',
          'Não, é útil, mas não é liderança por si só',
          'Só se ninguém mais quiser',
          'Tira pontos',
        ],
        1,
        'O que conta é como você ajuda o grupo a avançar.',
      ),
    ],
  }),
];

export const pensamentoCriticoTasks: SeedTask[] = [
  task({
    id: 'priorizar-e-justificar',
    title: 'Priorizar e justificar',
    topic: 'Pensamento crítico',
    xp: 45,
    reading: [
      'Pensamento crítico vale até 30 pontos. Ele aparece quando você define critérios, compara opções, enxerga riscos e muda de ideia diante de um argumento melhor.',
      'Uma boa justificativa tem o formato "escolhemos X porque Y, apesar de Z".',
    ],
    questions: [
      q(
        'Qual justificativa mostra mais pensamento crítico?',
        [
          'Escolhemos o rádio porque é legal.',
          'Escolhemos o rádio porque é o único jeito de pedir resgate, apesar da bateria baixa, por isso o painel solar vem junto.',
          'Escolhemos o rádio porque todo mundo escolheu.',
          'Escolhemos o rádio.',
        ],
        1,
        'Critério, comparação e risco num só argumento.',
      ),
      q(
        'Um colega traz um dado que derruba a sua ideia. O que fazer?',
        [
          'Defender a sua ideia até o fim',
          'Reconhecer e ajustar a proposta',
          'Ignorar o dado',
          'Mudar de assunto',
        ],
        1,
        'Mudar de ideia diante de evidência é sinal de pensamento crítico.',
      ),
      q(
        'Antes de debater os itens, o que ajuda o grupo a decidir melhor?',
        [
          'Sortear os itens',
          'Combinar critérios: o que mantém vivo hoje e o que leva ao resgate',
          'Escolher os itens mais caros',
          'Seguir a primeira ideia',
        ],
        1,
        'Critérios explícitos tornam a decisão defensável na apresentação.',
      ),
    ],
  }),
];
