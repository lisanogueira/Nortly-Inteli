import type { CareerContext } from '../../src/ai-tools/interfaces/resume-analyzer';

function career(
  careerId: string,
  name: string,
  summary: string,
  dayToDay: string[],
  stages: [string, string, boolean][],
): CareerContext {
  return {
    careerId,
    name,
    summary,
    dayToDay,
    stages: stages.map(([title, description, done], index) => ({
      id: `${careerId}-s${index + 1}`,
      title,
      description,
      done,
    })),
  };
}

export const careers = {
  backend: career(
    'backend',
    'Back-end',
    'Constrói APIs e serviços que guardam e processam os dados dos produtos digitais.',
    ['Desenvolver APIs REST', 'Modelar bancos de dados', 'Escrever testes automatizados'],
    [
      [
        'Fundamentos de programação',
        'Lógica, estruturas de dados e uma linguagem de back-end',
        true,
      ],
      ['Banco de dados e SQL', 'Modelagem relacional e consultas', false],
      ['APIs REST', 'Rotas, autenticação e validação', false],
      ['Testes e qualidade', 'Testes unitários e de integração', false],
    ],
  ),
  frontend: career(
    'frontend',
    'Front-end',
    'Cria as interfaces que as pessoas usam no navegador, com foco em usabilidade e acessibilidade.',
    ['Construir telas responsivas', 'Consumir APIs', 'Garantir acessibilidade'],
    [
      ['HTML, CSS e JavaScript', 'Fundamentos da web', true],
      ['React e componentes', 'Estado, props e composição', false],
      ['TypeScript', 'Tipagem em projetos reais', false],
      ['Testes e acessibilidade', 'Testes de componentes e boas práticas de a11y', false],
    ],
  ),
  dados: career(
    'dados',
    'Dados e IA',
    'Usa estatística e aprendizado de máquina para transformar dados em previsões e produtos inteligentes.',
    ['Limpar e explorar dados', 'Treinar e avaliar modelos', 'Comunicar resultados'],
    [
      ['Python para dados', 'pandas, numpy e notebooks', true],
      ['Estatística aplicada', 'Distribuições, testes e inferência', false],
      ['Machine learning', 'Modelos supervisionados e validação', false],
      ['Projeto de ponta a ponta', 'Do dado ao modelo publicado', false],
    ],
  ),
  cloud: career(
    'cloud',
    'Cloud',
    'Provisiona e opera a infraestrutura em nuvem em que as aplicações rodam.',
    ['Provisionar infraestrutura como código', 'Monitorar serviços', 'Automatizar implantações'],
    [
      ['Linux e redes', 'Administração básica e TCP/IP', true],
      ['Fundamentos de nuvem', 'Computação, armazenamento e rede na nuvem', false],
      ['Infraestrutura como código', 'Terraform ou similar', false],
      ['CI/CD e observabilidade', 'Pipelines, logs e métricas', false],
    ],
  ),
  seguranca: career(
    'seguranca',
    'Cibersegurança',
    'Protege sistemas e dados, detectando e respondendo a ameaças.',
    ['Analisar logs e alertas', 'Testar vulnerabilidades', 'Documentar incidentes'],
    [
      ['Fundamentos de segurança', 'Conceitos, criptografia e OWASP Top 10', true],
      ['Redes e sistemas', 'Linux, protocolos e ferramentas de rede', false],
      ['Monitoramento e SIEM', 'Logs, alertas e resposta a incidentes', false],
      ['Pentest básico', 'Reconhecimento e exploração em laboratório', false],
    ],
  ),
  analise: career(
    'analise',
    'Análise de dados',
    'Extrai, organiza e apresenta dados para apoiar decisões de negócio.',
    ['Escrever consultas SQL', 'Montar painéis', 'Apresentar insights'],
    [
      ['Excel e planilhas', 'Fórmulas, tabelas dinâmicas e limpeza', true],
      ['SQL', 'Consultas, junções e agregações', false],
      ['Visualização de dados', 'Power BI e boas práticas de gráficos', false],
      ['Python para análise', 'pandas e análise exploratória', false],
    ],
  ),
};
