export type TimelineStepId =
  | 'inscricoes'
  | 'isencao'
  | 'prova'
  | 'resultadoProva'
  | 'perfil'
  | 'projeto'
  | 'primeiraChamada'
  | 'matricula';

export interface TimelineStep {
  id: TimelineStepId;
  start: string;
  end: string;
}

export const timeline2027: TimelineStep[] = [
  { id: 'inscricoes', start: '2026-08-05', end: '2026-10-05' },
  { id: 'isencao', start: '2026-08-05', end: '2026-09-28' },
  { id: 'prova', start: '2026-10-10', end: '2026-10-18' },
  { id: 'resultadoProva', start: '2026-10-19', end: '2026-10-19' },
  { id: 'perfil', start: '2026-10-19', end: '2026-10-26' },
  { id: 'projeto', start: '2026-10-27', end: '2026-11-13' },
  { id: 'primeiraChamada', start: '2026-12-03', end: '2026-12-03' },
  { id: 'matricula', start: '2026-12-03', end: '2027-01-11' },
];

export const checklistGroups = [
  {
    id: 'checklist.groups.inscricao',
    items: [
      'checklist.items.inscricao.cpfProprio',
      'checklist.items.inscricao.email',
      'checklist.items.inscricao.taxa',
      'checklist.items.inscricao.opcoesCurso',
      'checklist.items.inscricao.formatoProva',
    ],
  },
  {
    id: 'checklist.groups.bolsa',
    items: [
      'checklist.items.bolsa.pedidoBolsa',
      'checklist.items.bolsa.declaracaoIsencao',
      'checklist.items.bolsa.documentosBolsa',
      'checklist.items.bolsa.indicacoes',
    ],
  },
  {
    id: 'checklist.groups.prova',
    items: [
      'checklist.items.prova.agenda',
      'checklist.items.prova.ambiente',
      'checklist.items.prova.conteudo',
    ],
  },
  {
    id: 'checklist.groups.perfil',
    items: [
      'checklist.items.perfil.redacao1',
      'checklist.items.perfil.redacao2',
      'checklist.items.perfil.extracurriculares',
      'checklist.items.perfil.comprovantes',
      'checklist.items.perfil.mapa',
    ],
  },
  {
    id: 'checklist.groups.projeto',
    items: [
      'checklist.items.projeto.agendaDinamica',
      'checklist.items.projeto.conflitoHorario',
      'checklist.items.projeto.atendimento',
    ],
  },
  {
    id: 'checklist.groups.matricula',
    items: [
      'checklist.items.matricula.requerimento',
      'checklist.items.matricula.certificado',
      'checklist.items.matricula.equivalencia',
      'checklist.items.matricula.taxaMatricula',
      'checklist.items.matricula.contrato',
      'checklist.items.matricula.financiamento',
    ],
  },
] as const;

export type ChecklistGroup = (typeof checklistGroups)[number];

export const totalItems = checklistGroups.reduce((sum, group) => sum + group.items.length, 0);

export type StepStatus = 'past' | 'current' | 'future';

export function stepStatus(step: TimelineStep, today: string): StepStatus {
  if (today > step.end) return 'past';
  if (today >= step.start) return 'current';
  return 'future';
}
