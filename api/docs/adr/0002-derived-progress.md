# ADR 0002: Progresso derivado de fatos

Data: 2026-10-21. Status: aceito.

## Contexto

O mock do web guardava XP, nível, streak e a posição na trilha como contadores mutáveis no `localStorage`. Contador mutável diverge do que de fato aconteceu (duplo clique, replay, reprocessamento) e não permite reconstruir semana, ranking ou álbum.

## Decisões

- **Estado do usuário é derivado de fatos gravados em modo append.** `task_attempts` (tentativas de quiz), `xp_events` (tarefa, etapa e bônus de streak) e `study_activities` (tarefa, timer, sala) são a fonte. Nível, XP total e semanal, streak, atividade diária, etapa atual e figurinhas saem deles. Só o desbloqueio de figurinha é gravado, porque precisa de data e de "visto".
- **Idempotência por `ON CONFLICT DO NOTHING`.** `xp_events` tem único `(user_id, kind, source_id)` e é gravado com `createMany({ skipDuplicates: true })`. Duas conclusões paralelas da mesma tarefa disputam o índice: quem perde recebe `false` de `XpLedger.award` e não paga XP, bônus de etapa nem dia de estudo. Use-cases que gravam XP rodam dentro de `retryOnUniqueViolation`. Para tarefa e etapa, o `source_id` é o `lineage_id`, não o id da linha da revisão (`docs/adr/0006-catalog-lineage-and-trail-switch.md`).
- **Módulos conversam por helpers da raiz exportados no `index.ts`** (`Trails`, `XpLedger`, `StudyDays`, `RankingBoard`, `AlbumBuilder`, `OnboardingWriter`), nunca por repositório de outro módulo. O lint de camadas passou a permitir que um helper da raiz importe o `index` de outro módulo.
- **Leitura cruzada de tabelas só em repositório.** Um repositório pode fazer join com tabela de outro módulo para ler (nome do usuário no ranking, XP da tarefa), mas só grava as tabelas do próprio módulo.
- **Funções de domínio são estruturais.** `domain/` não importa `interfaces/` nem outro módulo; por isso `buildTrailState`, `summarizeAttempts`, `gradeQuiz`, `rankWeekly` e `suggestCareers` declaram os fatos de que precisam e aceitam os tipos reais por compatibilidade estrutural.
- **Seed por reprodução.** `db:seed` monta os use-cases reais com `new`, um relógio mutável e a transação aberta, e reproduz o histórico (Ana, mentores, concorrentes) momento a momento. XP, nível, streak, bônus e ranking do seed saem das mesmas regras da API.
- **Lista de espera anônima não é gravada.** Sem contato não há a quem avisar; a rota responde `{ ok: true }`.
- **Compartilhar figurinha fica para o Plano 3**, porque cria um post em `community`.

## Consequências

- Reprocessar ou repetir uma chamada não duplica XP, bônus nem figurinha.
- Regras derivadas (curva de nível, janela da semana do ranking, cálculo de streak) valem para o histórico inteiro, sem migração de contadores. O XP de cada evento é gravado no próprio `xp_events`; mudar o valor de uma tarefa não reescreve o que já foi pago.
- Consultas de total e semana somam `xp_events`; se o volume crescer, a leitura vira projeção atrás de `XpLedger` sem mudar contratos.
- O fuso `America/Sao_Paulo` é aplicado em `src/common/sao-paulo-time.ts` para dia de estudo, semana do ranking e "hoje".
