export interface Challenge {
  id: string;
  title: string;
  theme: string;
  context: string;
  task: string;
  constraints: string[];
  deliverable: string;
}

export const challenges: Challenge[] = [
  {
    id: 'biblioteca-do-bairro',
    title: 'A biblioteca que ninguém visita',
    theme: 'Impacto social',
    context:
      'A biblioteca pública do bairro recebeu um acervo novo, mas tem menos de 10 visitas por semana. A prefeitura vai cortar a verba no próximo ano se nada mudar. Metade dos jovens da região diz que nem sabe onde ela fica.',
    task: 'Proponham uma solução para triplicar as visitas em seis meses.',
    constraints: [
      'Orçamento de R$ 5.000,00.',
      'A biblioteca abre só em horário comercial.',
      'A equipe tem duas funcionárias.',
    ],
    deliverable: 'Uma ação principal, como medir o resultado e o primeiro passo da semana que vem.',
  },
  {
    id: 'app-da-cantina',
    title: 'Fila na cantina',
    theme: 'Produto e tecnologia',
    context:
      'No intervalo de 20 minutos, a fila da cantina de uma escola chega a 15 minutos. Muitos alunos desistem e ficam sem comer. A dona da cantina tem um celular e uma impressora, e não entende de tecnologia.',
    task: 'Desenhem uma solução que reduza a espera para menos de 5 minutos.',
    constraints: [
      'Não dá para contratar mais funcionários.',
      'Nem todos os alunos têm celular com internet.',
      'A solução precisa estar funcionando em um mês.',
    ],
    deliverable: 'O fluxo da solução em passos, o que precisa ser construído e o maior risco.',
  },
  {
    id: 'enchente-na-escola',
    title: 'Depois da enchente',
    theme: 'Crise e priorização',
    context:
      'Uma enchente atingiu uma escola estadual no fim de semana. As salas do térreo ficaram sem uso por um mês, metade dos computadores estragou e as provas do bimestre começam em duas semanas.',
    task: 'Montem o plano das próximas duas semanas para que as aulas continuem.',
    constraints: [
      'Só há 4 salas no andar de cima para 10 turmas.',
      'A direção pode pedir ajuda a uma empresa do bairro, uma única vez.',
      'Nenhum aluno pode ficar sem fazer as provas.',
    ],
    deliverable: 'As três prioridades em ordem, quem faz o quê e o pedido para a empresa.',
  },
  {
    id: 'feira-de-ciencias',
    title: 'Um projeto para a feira',
    theme: 'Colaboração sob pressão',
    context:
      'O grupo de vocês tem três semanas para apresentar um projeto na feira de ciências da escola. Cada pessoa chegou com uma ideia diferente, e o grupo ainda não decidiu nada depois de duas reuniões.',
    task: 'Escolham um único projeto e dividam o trabalho até a feira.',
    constraints: [
      'Ninguém pode ficar sem uma parte clara do trabalho.',
      'O projeto precisa ter um protótipo que funcione na apresentação.',
      'O custo total não pode passar de R$ 200,00.',
    ],
    deliverable:
      'O projeto escolhido, o critério usado para escolher e o cronograma das três semanas.',
  },
  {
    id: 'onibus-noturno',
    title: 'Volta para casa à noite',
    theme: 'Cidades e dados',
    context:
      'Estudantes de um curso noturno saem às 22h30, e o último ônibus da linha passa às 22h20. Muitos voltam a pé por ruas mal iluminadas, e a evasão do curso subiu 30% no último ano.',
    task: 'Proponham uma solução e os dados que vocês usariam para convencer a prefeitura.',
    constraints: [
      'A prefeitura só muda horários com base em dados.',
      'O curso não tem verba para transporte próprio.',
      'A solução precisa valer já no próximo semestre.',
    ],
    deliverable: 'A proposta, os três dados mais importantes e como vocês os coletariam.',
  },
  {
    id: 'cooperativa-digital',
    title: 'A cooperativa que quer vender online',
    theme: 'Negócios',
    context:
      'Uma cooperativa de 30 artesãs vende peças só em uma feira mensal. Elas querem vender pela internet, mas nenhuma tem experiência com lojas virtuais, fotos de produto ou entregas.',
    task: 'Montem o plano para as primeiras 50 vendas online.',
    constraints: [
      'Orçamento de R$ 2.000,00.',
      'As artesãs têm só uma tarde por semana para o projeto.',
      'As peças são frágeis.',
    ],
    deliverable: 'O canal de venda escolhido, o papel das artesãs e como resolver a entrega.',
  },
];

export function findChallenge(id: string): Challenge | undefined {
  return challenges.find((challenge) => challenge.id === id);
}
