import type { SeedTask } from './seed-content-types';
import { q, task } from './seed-inteli-helpers';

export const aritmeticaTasks: SeedTask[] = [
  task({
    id: 'porcentagem-e-proporcao',
    title: 'Porcentagem e proporção',
    topic: 'Aritmética',
    xp: 40,
    reading: [
      'Porcentagem é uma fração de denominador 100. Aumentar 20% é multiplicar por 1,2; descontar 12% é multiplicar por 0,88. Aumentos e descontos seguidos se multiplicam, não se somam.',
      'Em regra de três, confira se as grandezas são diretamente proporcionais (mais peças, mais horas) ou inversamente proporcionais (mais máquinas, menos horas) antes de montar a conta.',
    ],
    questions: [
      q(
        'Um app de delivery cobra uma taxa de 12% sobre cada pedido. Em um mês, um restaurante vendeu R$ 25.000,00 em pedidos pelo app. Quanto o restaurante recebeu depois da taxa?',
        ['R$ 3.000,00', 'R$ 12.000,00', 'R$ 21.500,00', 'R$ 22.000,00', 'R$ 28.000,00'],
        3,
        'Receber 88% do total: 25.000 × 0,88 = 22.000.',
      ),
      q(
        'Uma startup aumentou em 20% o preço da assinatura e, um mês depois, deu 20% de desconto sobre o novo preço. Em relação ao preço original, o preço final ficou:',
        ['igual', '4% menor', '4% maior', '2% menor', '40% menor'],
        1,
        'Os fatores se multiplicam: 1,2 × 0,8 = 0,96, ou seja, 4% abaixo do original.',
      ),
      q(
        'Uma impressora 3D imprime 15 peças em 6 horas. Mantido o mesmo ritmo, quantas horas ela leva para imprimir 40 peças?',
        ['10', '14', '16', '18', '24'],
        2,
        'Cada peça leva 6/15 = 0,4 h. Então 40 × 0,4 = 16 horas.',
      ),
    ],
  }),
  task({
    id: 'raciocinio-logico',
    title: 'Raciocínio lógico',
    topic: 'Lógica',
    xp: 45,
    mentored: true,
    reading: [
      'A negação de "todo A é B" é "algum A não é B". A negação de "algum A é B" é "nenhum A é B".',
      'De "se P, então Q" e "não Q", conclui-se "não P". Mas de "se P, então Q" e "Q" não se conclui nada sobre P.',
      'Eventos que se repetem em ciclos voltam a coincidir no mínimo múltiplo comum (MMC) dos períodos.',
    ],
    questions: [
      q(
        'Qual é a negação da frase "Todo aluno do Inteli participa de um clube"?',
        [
          'Nenhum aluno do Inteli participa de um clube.',
          'Algum aluno do Inteli não participa de clube.',
          'Todo aluno do Inteli não participa de clube.',
          'Algum aluno do Inteli participa de um clube.',
          'Todo aluno do Inteli participa de dois clubes.',
        ],
        1,
        'Para negar "todo", basta um contraexemplo: existe ao menos um aluno que não participa.',
      ),
      q(
        'Três servidores fazem backup automático a cada 6, 8 e 10 horas. Eles fizeram backup juntos à 0h de uma segunda-feira. Depois de quantas horas os três farão backup juntos de novo?',
        ['24 horas', '48 horas', '120 horas', '240 horas', '480 horas'],
        2,
        'MMC(6, 8, 10) = 120. Os ciclos coincidem a cada 120 horas, ou 5 dias.',
      ),
      q(
        'Em uma empresa vale a regra: "Se o deploy passou nos testes, então ele vai para produção". Hoje, o deploy não foi para produção. Pode-se concluir que:',
        [
          'o deploy passou nos testes.',
          'o deploy não passou nos testes.',
          'o deploy foi para homologação.',
          'os testes estão errados.',
          'nada se pode concluir.',
        ],
        1,
        'Se P então Q; não Q; logo, não P. Se tivesse passado, teria ido para produção.',
      ),
    ],
  }),
];

export const funcoesTasks: SeedTask[] = [
  task({
    id: 'funcao-afim-e-quadratica',
    title: 'Função afim e quadrática',
    topic: 'Funções',
    xp: 50,
    reading: [
      'Custo total = custo fixo + custo por unidade × quantidade. O ponto de equilíbrio é onde receita e custo se igualam, e o lucro é zero.',
      'Numa função quadrática ax² + bx + c com a < 0, o valor máximo acontece no vértice, em x = −b / (2a).',
    ],
    questions: [
      q(
        'Uma marca de camisetas tem custo fixo mensal de R$ 8.000,00 e gasta R$ 15,00 para produzir cada peça, vendida a R$ 35,00. Quantas peças precisam ser vendidas no mês para que não haja prejuízo?',
        ['200', '229', '400', '533', '800'],
        2,
        'Cada peça deixa 35 − 15 = 20 reais. 8.000 / 20 = 400 peças.',
      ),
      q(
        'Um plano de nuvem cobra R$ 50,00 fixos mais R$ 0,20 por GB. Outro cobra apenas R$ 0,45 por GB. Para quantos GB os dois planos custam o mesmo valor?',
        ['100', '150', '200', '250', '300'],
        2,
        '50 + 0,20x = 0,45x, então 0,25x = 50 e x = 200 GB. Acima disso, o primeiro plano é mais barato.',
      ),
      q(
        'O lucro de um aplicativo, em milhares de reais, é L(x) = −2x² + 160x − 1.200, em que x é o número de anúncios por dia. Qual valor de x dá o maior lucro?',
        ['20', '30', '40', '60', '80'],
        2,
        'Vértice: x = −160 / (2 × −2) = 40. O lucro máximo é L(40) = 2.000.',
      ),
    ],
  }),
  task({
    id: 'exponencial-e-logaritmo',
    title: 'Exponencial e logaritmo',
    topic: 'Funções',
    xp: 55,
    reading: [
      'Crescimento exponencial multiplica pelo mesmo fator a cada período: N(t) = N₀ × fatorᵗ.',
      'O logaritmo responde "quantas vezes eu multiplico?". Uma busca binária em n itens ordenados faz cerca de log₂ n comparações, porque cada passo corta a lista ao meio.',
    ],
    questions: [
      q(
        'Um app começou com 500 usuários, e o número de usuários dobra a cada mês. Quantos usuários ele terá depois de 6 meses?',
        ['3.000', '6.000', '16.000', '32.000', '64.000'],
        3,
        '500 × 2⁶ = 500 × 64 = 32.000.',
      ),
      q(
        'Um vírus de computador triplica o número de máquinas infectadas a cada hora, começando por uma. Depois de quantas horas haverá 729 máquinas infectadas?',
        ['3', '5', '6', '9', '243'],
        2,
        '3ᵗ = 729 = 3⁶, então t = 6.',
      ),
      q(
        'Uma busca binária divide uma lista ordenada ao meio a cada passo. Em uma lista com 1.048.576 (2²⁰) nomes, quantas vezes, aproximadamente, a lista é cortada ao meio até sobrar um nome?',
        ['10', '20', '32', '512', '1.024'],
        1,
        'Cada corte divide por 2. Depois de 20 cortes, 2²⁰ ÷ 2²⁰ = 1. Por isso log₂ 2²⁰ = 20.',
      ),
    ],
  }),
];
