import type { SeedTask } from './seed-content-types';
import { q, task } from './seed-inteli-helpers';

export const storytellingTasks: SeedTask[] = [
  task({
    id: 'estrutura-da-historia',
    title: 'A estrutura da história',
    topic: 'Storytelling',
    xp: 40,
    reading: [
      'As redações aprovadas costumam seguir quatro movimentos: gancho (uma cena ou frase que prende), conflito (o problema ou o "não"), ação (o que você fez) e virada (o que mudou e por que o Inteli é o próximo passo).',
      'Exemplos de gancho que funcionaram: "Quatro anos, quatro tentativas, quatro fracassos." e uma frase ouvida na infância que marcou a pessoa. Os dois começam no meio da cena, sem introdução.',
    ],
    questions: [
      q(
        'Qual abertura funciona melhor como gancho?',
        [
          'Desde pequena, sempre gostei muito de tecnologia.',
          '"Isso não é coisa de mulher." A frase, dita em tom casual, foi o ponto de partida.',
          'Nesta redação vou falar sobre a minha trajetória.',
          'A tecnologia está cada vez mais presente na sociedade.',
        ],
        1,
        'Ela começa numa cena concreta, com tensão, e faz o leitor querer saber o que veio depois.',
      ),
      q(
        'Qual é a ordem dos quatro movimentos?',
        [
          'Ação, gancho, virada, conflito',
          'Gancho, conflito, ação, virada',
          'Conflito, virada, gancho, ação',
          'Virada, ação, conflito, gancho',
        ],
        1,
        'Prender, apresentar o problema, mostrar a sua ação e fechar com a mudança.',
      ),
      q(
        'O que diferencia storytelling de um texto dissertativo do ENEM?',
        [
          'Não precisa de argumentação',
          'É narrado em primeira pessoa e sustenta a tese com a sua própria história',
          'Pode ter qualquer tamanho',
          'Não é corrigido pela gramática',
        ],
        1,
        'A argumentação continua valendo 30 pontos, mas a prova é a sua trajetória.',
      ),
    ],
  }),
  task({
    id: 'mostrar-nao-contar',
    title: 'Mostrar, não contar',
    topic: 'Storytelling',
    xp: 45,
    mentored: true,
    reading: [
      'Dizer "sou resiliente" é contar. Descrever três anos batendo na porta da coordenação até ouvir "talvez no próximo ano" é mostrar. A banca acredita no que é mostrado.',
      'Detalhes concretos (um número, um nome, um objeto, uma fala) valem mais do que adjetivos. Corte adjetivos que o fato já prova.',
    ],
    questions: [
      q(
        'Qual frase mostra em vez de contar?',
        [
          'Sou uma pessoa muito persistente.',
          'Por três anos, voltei toda semana à sala da coordenação com a mesma proposta.',
          'Nunca desisto dos meus sonhos.',
          'Tenho grande capacidade de liderança.',
        ],
        1,
        'O fato concreto prova a persistência sem precisar do adjetivo.',
      ),
      q(
        'Ao revisar, o que fazer com "fiz um projeto muito incrível e inovador"?',
        [
          'Manter, porque mostra entusiasmo',
          'Trocar os adjetivos pelo que o projeto faz e para quem',
          'Acrescentar mais adjetivos',
          'Apagar o projeto do texto',
        ],
        1,
        'Exemplo: "um site que se atualiza a cada quatro dias e já ajudou X estudantes".',
      ),
      q(
        'Por que usar uma fala real dentro da redação?',
        [
          'Para aumentar o número de palavras',
          'Porque cria cena e emoção em poucas palavras',
          'Porque a banca exige diálogo',
          'Para citar uma autoridade',
        ],
        1,
        'Uma fala curta coloca o leitor dentro da cena.',
      ),
    ],
  }),
];

export const redacaoTasks: SeedTask[] = [
  task({
    id: 'rubrica-oficial',
    title: 'A rubrica oficial',
    topic: 'Redação',
    xp: 45,
    reading: [
      'Pelo edital 2027, são duas redações de 450 a 600 palavras, cada uma valendo até 40 pontos: 10 de gramática, coesão, coerência e contextualização e 30 de argumentação e pensamento crítico.',
      'Duas pessoas corrigem cada redação às cegas. Se as notas diferirem em 8 pontos ou mais, há uma terceira correção. Nota zero em qualquer redação elimina o candidato.',
    ],
    questions: [
      q(
        'Quantos pontos a argumentação e o pensamento crítico valem em cada redação?',
        ['10', '20', '30', '40'],
        2,
        'São 30 dos 40 pontos. É onde a história precisa sustentar uma ideia.',
      ),
      q(
        'Qual é o limite de palavras de cada redação?',
        ['De 300 a 450', 'De 450 a 600', 'De 600 a 800', 'Não há limite'],
        1,
        'Entre 450 e 600 palavras. As redações aprovadas da pasta ficam entre 585 e 600.',
      ),
      q(
        'Quando entra uma terceira correção?',
        [
          'Sempre',
          'Quando as duas notas diferem em 8 pontos ou mais',
          'Quando o candidato pede revisão',
          'Quando a nota é zero',
        ],
        1,
        'O edital não prevê revisão a pedido do candidato.',
      ),
    ],
  }),
  task({
    id: 'extracurriculares',
    title: 'Atividades extracurriculares',
    topic: 'Extracurriculares',
    xp: 35,
    reading: [
      'Você pode informar até 3 atividades realizadas de 2024 a 2026, que valem até 20 pontos. Elas são opcionais, mas são pontos que muita gente deixa na mesa.',
      'Para cada atividade, descreva o seu papel, o que você entregou e um resultado mensurável. Projetos próprios, voluntariado, olimpíadas, competições e trabalho contam.',
    ],
    questions: [
      q(
        'Quantas atividades extracurriculares podem ser informadas no processo 2027?',
        ['1', '3', '5', 'Quantas quiser'],
        1,
        'Até 3 atividades, de 2024 a 2026, valendo até 20 pontos.',
      ),
      q(
        'Qual descrição de atividade é mais forte?',
        [
          'Participei do grêmio.',
          'Presidente do grêmio: organizei 4 campanhas e reformamos a sala de estudos.',
          'Gosto muito de política estudantil.',
          'Grêmio, 2025.',
        ],
        1,
        'Papel, entrega e resultado concreto.',
      ),
      q(
        'Uma seletiva nacional de competição técnica serve como atividade extracurricular?',
        [
          'Não, só valem cursos pagos',
          'Sim, competições e olimpíadas contam',
          'Só se você ganhou medalha',
          'Só se foi antes de 2024',
        ],
        1,
        'Participar de competições conta. Descreva o seu papel e o que aprendeu.',
      ),
    ],
  }),
];
