export type NoticeKind = 'verified' | 'refused' | 'undo';

export interface DecisionNotice {
  title: string;
  body: string;
}

const notices: Record<NoticeKind, DecisionNotice> = {
  verified: {
    title: 'Você agora é mentor(a) da Wave no Nortly',
    body: 'Sua participação na Comunidade Wave foi confirmada. O selo já aparece no seu perfil.',
  },
  refused: {
    title: 'Sua candidatura a mentor foi recusada',
    body: 'Veja o motivo na página de mentoria. Você pode tentar de novo depois do prazo.',
  },
  undo: {
    title: 'Sua candidatura voltou para análise',
    body: 'A decisão anterior foi desfeita. Avisamos assim que a revisão terminar.',
  },
};

export function decisionNotice(kind: NoticeKind): DecisionNotice {
  return notices[kind];
}

export function decisionDedupeKey(decisionId: string): string {
  return `mentorship-decision:${decisionId}`;
}
