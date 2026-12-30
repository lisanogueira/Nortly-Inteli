# Nortly Web

App web do Nortly (carreira tech gamificada). React 19 + Vite 8 + TypeScript 6 strict + Tailwind v4 + TanStack Router/Query + react-hook-form/zod + i18next (pt-BR). Arquitetura modular inspirada no catalogo-os. **Sem testes por enquanto** (decisão do dono do produto).

## Comandos

| Comando                                    | Quando                                                                                                                                       |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                              | App em `http://127.0.0.1:5180` contra a API em `127.0.0.1:3333` (proxy `/api`)                                                               |
| `npm run check`                            | Definição de pronto: typecheck, lint, format, estrutura e build                                                                              |
| `npm run design:shoot [nomes]`             | (app em `npm run dev` com a API local e o seed) Screenshot das telas web do design (`scripts/design-screens.ts`) em `design-diff/app`        |
| `npm run design:compare [nomes]`           | Lado a lado design × app em `design-diff/compare`                                                                                            |
| `node scripts/shoot-route.ts <rota> <png>` | Screenshot de qualquer rota logado como a demo (Ana); `LOGIN_EMAIL=<e-mail>` (ou `EMAIL`) fotografa como outra pessoa. `ANON=true` sem login |

Login de demo (API local com `npm run db:seed`): Google/GitHub entram como Ana pelo `FakeOAuthProvider` (vale em `dev`). E-mail: `ana@nortly.dev` / `nortly123`. O onboarding vem primeiro (público, rascunho em localStorage) e a conta é criada no último passo, com celular obrigatório, via `POST /onboarding/register`; `/cadastro` redireciona para `/onboarding`.

## Design de referência

`design-source/` é o design v0.3 (tema claro, cores chapadas, sem gradiente, sem borda nos cartões). `web/<tela>.png|html|txt` são as pranchas web (1440 px) e a fonte da verdade visual; `pages/<tela>.html` são as pranchas originais completas, várias são protótipos clicáveis com os estados dentro (abrir no navegador); `tokens.css` é o CSS do design; `mobile/` tem referências mobile; `docs/` tem arquitetura de telas, cobertura do MVP e `fundamentos-v0.3.txt` (regras visuais). `web/mapa-dos-fluxos` lista os fluxos e as pendências.

Regras visuais v0.3: uma cor, uma função (teal ação e progresso, brasa XP e streak, violeta gente e mentoria, azul IA, rosa plano, erro só erro). Bloco de cor cheia com texto escuro (`text-ink`), nunca texto branco sobre teal ou brasa. Chips sem borda: fundo `*-tint` com texto `*-deep`. Só o botão principal tem degrau (`shadow-ledge-teal`). Cartão: `bg-surface rounded-28` sem borda.

## Camadas

`app → routes → features → shared`. O lint (`boundaries/dependencies`) barra qualquer outra direção.

- `src/app/`: bootstrap, providers, router, query client, `i18n-resources.ts`, `styles.css` (tokens do DS no `@theme`).
- `src/routes/`: rotas por arquivo, finas. `_app.tsx` exige sessão e onboarding concluído e monta `AppLayout`; `entrar`, `cadastro` (redirect), `esqueci-senha`, `redefinir-senha` e `onboarding` (público) ficam fora.
- `src/features/<nome>/`: um domínio por pasta (receita abaixo). De fora, só se importa `@/features/<nome>` (index).
- `src/shared/`: `ui/` (design system), `lib/` (`cn`, `http`, `api-error`, `env`, `format`, `keyboard`), `i18n/`.

## Receita de feature

| Pasta           | Conteúdo                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------- |
| `interfaces/`   | `<entidade>.interface.ts`: modelos e contratos                                                |
| `schemas/`      | zod, `satisfies z.ZodType<Entidade>`; schemas de formulário                                   |
| `services/`     | `<nome>.service.ts` (axios via `http`, resposta validada com zod) e `<nome>.queries.ts`       |
| `hooks/`        | Toda a lógica. Estado de página como união discriminada (`loading`/`error`/`empty`/`success`) |
| `components/`   | Visual puro, props tipadas, sem `useEffect`, sem services, sem react-query                    |
| `pages/`        | Chama um hook, trata estados com early return, compõe componentes                             |
| `i18n/pt-br.ts` | Textos da feature (`as const`), namespace registrado em `src/app/i18n-resources.ts`           |
| `index.ts`      | API pública                                                                                   |

## Regras

- Sem comentários no código (lint `local/no-comments`). O porquê vai no commit ou em docs.
- Sem `any`, `@ts-ignore` ou `as` para calar o compilador. `interface` para objeto; `type` para união/função.
- Arquivos e pastas em `kebab-case` (exceto `src/routes/`). Máximo de 250 linhas por arquivo.
- Texto visível sempre via `t()` (lint `i18next/no-literal-string`).
- Estilo só com tokens do tema (`bg-surface`, `text-ink`, `text-ink-2`, `bg-teal-tint`, `text-t2`, `rounded-28`, `shadow-ledge-teal`...). Classe fora do tema é erro de lint.
- Ícones só via `<Icon name>` de `@/shared/ui/icon`. O registro (`shared/ui/icon-registry.ts`) mapeia nomes para `lucide-react`; logos de marca (GitHub, LinkedIn, Google) vêm de `react-icons`. Ícone novo entra no registro, nunca SVG solto.
- Números e moeda via `@/shared/lib/format` (nunca `toLocaleString`/`Intl` direto).
- Página com dados trata loading, erro, vazio e sucesso, nessa ordem.
- Formulário: react-hook-form + zod + `zodResolver`.
- Mutations com `onError` mostrando feedback (toast via `useToast` de `@/shared/ui/toast-context`).
- Telas autenticadas usam `AppPage` de `@/features/shell` (`kicker`, `title`, `lead` opcional). Não existe mais coluna lateral direita.
- Comparação visual: `design:shoot`/`design:compare` usam `scripts/design-screens.ts`; passos antes do screenshot (cliques) ficam em `scripts/design-prepare/<tela>.ts` (export default `(page) => Promise<void>`).

## Regras de negócio (resumo)

Fonte: `design-source/docs/cobertura-mvp.txt` e as regras v2 do produto. Login só Google, GitHub e e-mail. XP fixo por tarefa (30 a 60), etapa +50, 7 dias seguidos +100, timer não dá XP. Nível 2 com 100 XP e cada nível pede 50 XP a mais que o anterior. Streak conta o dia com 1 tarefa aprovada ou 15 min de timer. Tarefa só conclui com 2 de 3 acertos no mini quiz. Ranking semanal por XP, reinicia segunda 00:00, mostra apelido e XP. IA: 1 currículo e 1 entrevista por mês no grátis, 10 no pago (R$ 19,90 configurável); arquivo e áudio apagados após a análise. Perfil público por padrão (a pessoa pode desligar cada item). Sem tela de idade.

## Admin

`admin/` é um aplicativo separado no mesmo repositório, com router/TypeScript/build próprios; não montar o shell nem exigir onboarding de aluno. Mantém a mesma receita de features, texto via i18next e componentes compartilhados (`@/shared/ui`). Alias `@admin` aponta para `admin/src`; `@` continua apontando para `src` do web.

- `npm run dev:admin:mock`: preview em `127.0.0.1:5181`, MSW e dados fictícios. Google/MFA são simulados (código `123456`).
- `npm run check:all`: valida os dois apps. `npm run check:admin`: gate do Admin.
- `npm run build:admin`: saída `dist-admin`; acesso operacional bloqueado até integrar a API. `build:admin:mock` gera apenas demonstração.
- Referências visuais: `design-source/admin/pages/`. SPEC/PLAN/execução: `.specs/features/admin/`.
- Não importar shell/rotas/providers do aluno para o Admin nem misturar registros globais de router. Não publicar MSW como painel de produção.

## Cabeçalhos de segurança

`amplify.yml` define `frontend.customHeaders` (HSTS, nosniff, Referrer-Policy, X-Frame-Options, CSP); o admin usa o mesmo conjunto, documentado em `docs/admin-deploy.md`. O CSP não aceita script inline (o tema inicial vem de `public/theme-init.js`). Revalide o CSP no navegador após o deploy e ao adicionar origem externa (fonte, imagem, API).

## App instalável (PWA)

`public/manifest.json`, `public/icons/`, `public/offline.html` e `public/sw.js`, registrado só no build de produção por `src/app/register-service-worker.ts`. O service worker guarda apenas `/assets/` (nomes com hash) e a tela sem conexão. Páginas vêm sempre da rede e `/api` nunca passa por ele, para não quebrar o login com Google nem mostrar dado antigo. Ao mudar `offline.html` ou o ícone dela, suba a versão de `OFFLINE_CACHE`.
