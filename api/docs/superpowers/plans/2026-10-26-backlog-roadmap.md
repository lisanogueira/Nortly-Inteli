# Backlog e troca de trilha: roadmap dos planos

Spec: `docs/superpowers/specs/2026-10-26-backlog-e-troca-de-trilha-design.md`.

São quatro planos, executados nesta ordem. Cada um termina com `npm run check` verde nos repositórios que toca (`nortly-api` e, quando for o caso, `nortly-web`) e com software funcionando.

| Plano                                                                                      | Entrega                                                                                                                                                                                                                                    | Repositórios                             | Seções da spec                  |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------------- |
| 1. Endurecimento da API (`2026-10-26-plan-1-api-hardening.md`)                             | `Promise.all` em série dentro do `Tx` e trava contra o aviso do `pg`, lock em `Avatars.replace`, seed de catálogo validando as regras de publicação, rate limit, purga de `refresh_tokens`, cache de status no `AuthGuard` (`AccessCache`) | `nortly-api`                             | 4.6, 4.7, 4.9, 4.10, 4.11, 4.12 |
| 2. Remoção do mock do web (`2026-10-26-plan-2-web-mock-removal.md`)                        | Web do aluno sem MSW, scripts de screenshot contra a API real com o seed; admin mantém o mock dele                                                                                                                                         | `nortly-web`                             | 4.14                            |
| 3. Conta e perfil (`2026-10-26-plan-3-account-profile.md`)                                 | Redefinir senha (API, invalidação de access token por `passwordChangedAt`, tela), bio do mentor, perfil público de quem não é mentor, `/trilha/concluida` com trilha inacabada                                                             | `nortly-api`, `nortly-web`               | 4.2, 4.3, 4.4, 4.5, 4.8         |
| 4. Merge de catálogo e troca de trilha (`2026-10-26-plan-4-catalog-merge-trail-switch.md`) | `lineage_id` em etapa e tarefa, `originId` obrigatório na publicação, matrícula seguindo a revisão atual com progresso e XP por lineage, `GET /trail/careers`, `POST /trail/switch`, tela `/trilha/trocar`                                 | `nortly-api`, `nortly-web` (web e admin) | 4.1                             |

Dependências:

- O Plano 3 usa o `AccessCache` do Plano 1 (`src/auth/access-cache.ts`, `invalidate(userId: string): void`) e o mecanismo de rate limit por rota do Plano 1 para limitar `POST /auth/password/reset`.
- Os Planos 3 e 4 partem do web sem mock (Plano 2) e não criam handlers de MSW.
- O Plano 4 é independente dos Planos 1 e 3 no código, mas roda por último porque é o maior e o que mais mexe em dados.

A verificação no navegador (4.13) fica distribuída: cada plano que muda tela tira os screenshots das rotas que mudou, e o Plano 4 fecha com a rodada completa.

O `docs/backlog.md` é atualizado por cada plano, item a item, conforme ele fecha.
