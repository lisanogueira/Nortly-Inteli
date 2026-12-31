import type { SeedTask } from './seed-content-types';
import { q, task } from './seed-inteli-helpers';

export const geometriaTasks: SeedTask[] = [
  task({
    id: 'plana-e-espacial',
    title: 'Geometria plana e espacial',
    topic: 'Geometria',
    xp: 45,
    reading: [
      'Teorema de Pitágoras: a² = b² + c². Área do círculo: πr². Volume do cilindro: πr²h. 1 m³ = 1.000 litros.',
      'Ao multiplicar as medidas lineares por k, a área é multiplicada por k² e o volume por k³.',
    ],
    questions: [
      q(
        'Um cabo de rede vai cruzar uma sala retangular de 8 m por 6 m pela diagonal do piso. Qual o comprimento mínimo do cabo?',
        ['7 m', '10 m', '12 m', '14 m', '48 m'],
        1,
        '√(8² + 6²) = √100 = 10 m.',
      ),
      q(
        'Uma caixa d’água cilíndrica tem raio de 1 m e altura de 2 m. Usando π = 3, qual é a sua capacidade?',
        ['600 L', '2.000 L', '3.000 L', '6.000 L', '12.000 L'],
        3,
        'V = 3 × 1² × 2 = 6 m³ = 6.000 litros.',
      ),
      q(
        'O logo circular de um app teve o raio dobrado na nova versão. O que acontece com a área do logo?',
        ['Dobra', 'Triplica', 'Quadruplica', 'Aumenta 50%', 'Não muda'],
        2,
        'A área depende de r². Com 2r, a área fica 4 vezes maior.',
      ),
    ],
  }),
  task({
    id: 'geometria-analitica',
    title: 'Geometria analítica',
    topic: 'Geometria analítica',
    xp: 50,
    mentored: true,
    reading: [
      'Distância entre pontos: d = √((x₂ − x₁)² + (y₂ − y₁)²). Ponto médio: a média das coordenadas.',
      'A reta y = mx + n tem coeficiente angular m = (y₂ − y₁) / (x₂ − x₁) e corta o eixo y em n.',
    ],
    questions: [
      q(
        'Em um mapa cartesiano, em metros, um drone está em A(1, 2) e outro em B(7, 10). Qual a distância entre eles?',
        ['6 m', '8 m', '10 m', '14 m', '100 m'],
        2,
        '√(6² + 8²) = √100 = 10 m.',
      ),
      q(
        'Qual é a equação da reta que passa pelos pontos (0, 3) e (2, 7)?',
        ['y = 2x + 3', 'y = 3x + 2', 'y = x + 3', 'y = 4x + 3', 'y = 2x + 7'],
        0,
        'm = (7 − 3) / (2 − 0) = 2, e a reta corta o eixo y em 3.',
      ),
      q(
        'Duas antenas estão nos pontos (2, 4) e (8, 10). Um repetidor será instalado exatamente no meio delas. Quais são as coordenadas do repetidor?',
        ['(3, 3)', '(5, 7)', '(6, 6)', '(10, 14)', '(4, 5)'],
        1,
        'Ponto médio: ((2 + 8) / 2, (4 + 10) / 2) = (5, 7).',
      ),
    ],
  }),
];

export const trigonometriaTasks: SeedTask[] = [
  task({
    id: 'trigonometria',
    title: 'Trigonometria',
    topic: 'Trigonometria',
    xp: 50,
    reading: [
      'No triângulo retângulo: seno = oposto / hipotenusa, cosseno = adjacente / hipotenusa, tangente = oposto / adjacente.',
      'Valores notáveis: sen 30° = 1/2, tg 45° = 1, cos 60° = 1/2. Para qualquer ângulo, sen²θ + cos²θ = 1.',
    ],
    questions: [
      q(
        'Uma rampa de acessibilidade tem 4 m de comprimento e inclinação de 30° com o chão. Qual a altura que ela vence?',
        ['1 m', '2 m', '2√3 m', '3 m', '4 m'],
        1,
        'Altura = 4 × sen 30° = 4 × 1/2 = 2 m.',
      ),
      q(
        'A sombra de uma antena mede 10 m quando o sol está a 45° do horizonte. Qual a altura da antena?',
        ['5 m', '10 m', '10√2 m', '10√3 m', '20 m'],
        1,
        'tg 45° = altura / 10 = 1, então a altura é 10 m.',
      ),
      q(
        'Um sensor calcula sen²(θ) + cos²(θ) para o ângulo θ de um braço robótico. Qual é o resultado?',
        ['0', '1', '2', 'Depende de θ', 'tg θ'],
        1,
        'É a relação fundamental da trigonometria: vale 1 para qualquer ângulo.',
      ),
    ],
  }),
  task({
    id: 'matrizes-e-vetores',
    title: 'Matrizes e vetores',
    topic: 'Matrizes e vetores',
    xp: 55,
    reading: [
      'Determinante 2 × 2: det $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ = ad − bc.',
      'No produto de matrizes, cada elemento é a soma dos produtos da linha da primeira pela coluna da segunda. Vetores se somam coordenada a coordenada.',
    ],
    questions: [
      q(
        'Qual é o determinante da matriz $\\begin{pmatrix} 2 & 3 \\\\ 1 & 4 \\end{pmatrix}$?',
        ['−5', '5', '8', '11', '14'],
        1,
        '2 × 4 − 3 × 1 = 8 − 3 = 5.',
      ),
      q(
        'A matriz A = $\\begin{pmatrix} 2 & 1 \\\\ 0 & 3 \\end{pmatrix}$ multiplica o vetor coluna B = $\\begin{pmatrix} 1 \\\\ 2 \\end{pmatrix}$. Qual é o resultado A × B?',
        [
          '$\\begin{pmatrix} 4 \\\\ 6 \\end{pmatrix}$',
          '$\\begin{pmatrix} 3 \\\\ 3 \\end{pmatrix}$',
          '$\\begin{pmatrix} 2 \\\\ 6 \\end{pmatrix}$',
          '$\\begin{pmatrix} 5 \\\\ 7 \\end{pmatrix}$',
          '$\\begin{pmatrix} 4 \\\\ 3 \\end{pmatrix}$',
        ],
        0,
        'Linha 1: 2 × 1 + 1 × 2 = 4. Linha 2: 0 × 1 + 3 × 2 = 6.',
      ),
      q(
        'Um robô faz o deslocamento u = (2, −1) e depois v = (1, 3). Qual é o deslocamento total?',
        ['(3, 2)', '(1, −4)', '(2, −3)', '(3, 4)', '(1, 2)'],
        0,
        'Soma coordenada a coordenada: (2 + 1, −1 + 3) = (3, 2).',
      ),
    ],
  }),
];
