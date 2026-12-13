const staleVersion =
  'Outra pessoa alterou este item. A tela foi atualizada e o que você digitou foi mantido.';

export const failuresPtBr = {
  failures: {
    forbidden: 'Você não tem permissão para esta ação.',
    conflict: staleVersion,
    invalid: 'Confira os campos e tente novamente.',
    failure: 'Não foi possível concluir. Tente novamente.',
    stale_version: staleVersion,
    not_in_review: 'Esta proposta já foi decidida. A tela foi atualizada.',
    undo_expired: 'O prazo de 10 minutos para desfazer terminou.',
    undo_not_applicable:
      'Não dá mais para desfazer: o mentor reenviou ou a proposta já virou rascunho.',
    trail_not_found: 'Proposta não encontrada.',
    already_converted: 'Esta proposta já foi convertida em rascunho.',
    draft_not_found: 'Rascunho não encontrado ou já descartado.',
    career_not_found: 'Carreira não encontrada.',
    draft_not_publishable: 'O rascunho tem pendências e não pode ser publicado.',
    recent_mfa_required: 'Confirme o segundo fator para continuar.',
  },
} as const;
