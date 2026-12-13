import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { noComments } from './no-comments.ts';

const ruleTester = new RuleTester({
  languageOptions: { parser: tseslint.parser },
});

ruleTester.run('no-comments', noComments, {
  valid: [
    'const answer = 42;',
    '// eslint-disable-next-line no-console\nconsole.log(1);',
    '/* eslint-disable no-console */\nconsole.log(1);',
    '// @ts-expect-error chave inexistente\nconst value: number = "a";',
    '/// <reference types="vite/client" />\nexport {};',
  ],
  invalid: [
    {
      code: '// explica algo\nconst answer = 42;',
      errors: [{ messageId: 'noComments' }],
    },
    {
      code: '/* bloco */\nconst answer = 42;',
      errors: [{ messageId: 'noComments' }],
    },
    {
      code: 'const answer = 42; // TODO depois',
      errors: [{ messageId: 'noComments' }],
    },
    {
      code: '/** docstring */\nexport function run() {}',
      errors: [{ messageId: 'noComments' }],
    },
  ],
});
