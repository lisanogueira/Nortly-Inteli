import type { DecisionNotice } from './decision-notices';

export type TrailNoticeKind = 'approved' | 'adjust' | 'refused' | 'undo';

const notices: Record<TrailNoticeKind, DecisionNotice> = {
  approved: {
    title: 'Sua proposta de trilha foi aprovada',
    body: 'Obrigado pela contribuição. A equipe pode usá-la como base para o catálogo.',
  },
  adjust: {
    title: 'Sua proposta de trilha precisa de ajustes',
    body: 'Veja a mensagem da equipe na página de mentoria e envie uma nova proposta.',
  },
  refused: {
    title: 'Sua proposta de trilha foi recusada',
    body: 'Veja o motivo na página de mentoria. Você pode enviar outra proposta.',
  },
  undo: {
    title: 'Sua proposta de trilha voltou para análise',
    body: 'A decisão anterior foi desfeita. Avisamos assim que a revisão terminar.',
  },
};

export function trailDecisionNotice(kind: TrailNoticeKind): DecisionNotice {
  return notices[kind];
}

export function trailDecisionDedupeKey(decisionId: string): string {
  return `mentor-trail-decision:${decisionId}`;
}
