import type { Rule } from 'eslint';

const directivePattern =
  /^\s*(eslint-disable|eslint-enable|eslint |global |@ts-expect-error|@ts-nocheck|prettier-ignore|\/ <reference)/;

export const noComments: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      noComments:
        'Comentários não são permitidos. Use nomes claros; o porquê vai no commit ou em docs/.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (directivePattern.test(comment.value)) continue;
          if (!comment.loc) continue;
          context.report({ loc: comment.loc, messageId: 'noComments' });
        }
      },
    };
  },
};
