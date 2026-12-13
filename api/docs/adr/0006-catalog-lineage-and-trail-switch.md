# ADR 0006: Lineage do catálogo, merge de progresso e troca de trilha

Data: 2026-10-27. Status: aceito.

## Contexto

Desde o Marco 2 do Admin, cada publicação gera linhas novas de `stages` e `tasks`, e a matrícula (`trail_enrollments.revision_id`) prendia a pessoa à revisão em que entrou. Quem já estava numa carreira nunca via a revisão nova, e o progresso (`task_attempts`, `xp_events`) apontava para ids de linhas que só existem naquela revisão. Ao mesmo tempo, o produto passou a permitir trocar de trilha, o que exige que o progresso de uma carreira sobreviva ao tempo longe dela. Especificação: `docs/superpowers/specs/2026-10-26-backlog-e-troca-de-trilha-design.md`, seções 4.1.0 a 4.1.3. Plano: `docs/superpowers/plans/2026-10-26-plan-4-catalog-merge-trail-switch.md`.

## Decisões

1. **`lineage_id` obrigatório** em `stages` e `tasks` (`NOT NULL`, indexado). O backfill é `lineage_id = id`. Todo escritor (publicação, seed, helpers de teste) grava o campo explicitamente.
2. **Revisão de base para resolver `originId`:** `draft.basedOnRevisionId`, ou a revisão atual da carreira quando o rascunho não tem base. `originId` de etapa só casa com etapa da base, e de tarefa só com tarefa da base. O lineage da linha nova é o da linha de origem; sem origem, é o próprio id.
3. **Quando o `originId` é exigido:** se a carreira tem qualquer revisão (`lastRevisionNumber > 0`). Chave ausente dá `origin_required`. Valor desconhecido na base dá `origin_not_found`. Valor repetido entre etapas, ou entre tarefas, dá `origin_duplicated` na segunda ocorrência. `null` declara item novo. Os mesmos issues aparecem na visão do rascunho no admin (`CatalogLineage.issues`).
4. **A publicação trava a carreira antes de calcular os issues.** Assim a base lida é a mesma que entra no materialize.
5. **Recomendação e feedback atravessam a revisão.** Uma recomendação nova cuja etapa herdou o lineage, e que tem `mentorId`, `materialTitle` e `quote` iguais aos da revisão que estava vigente, herda o `hiddenAt` e cópias das linhas de `recommendation_feedback` (`helped`, `reported`). Sem isso, publicar faria reaparecer para todo mundo o que a moderação escondeu. O estado vem da revisão vigente (e não da base do rascunho), porque é nela que a moderação atua.
6. **Figurinhas não precisam de ponte.** `sticker_unlocks` guarda ids globais (`trail-complete`, `first-task`...), e o álbum só acrescenta. Como o desbloqueio só é gravado quando o álbum é aberto, `first-task` e `first-try` passaram a sair das tentativas de qualquer trilha (`Trails.progressOf`), para que trocar de trilha antes de abrir o álbum não os perca.
7. **`trail_enrollments.revision_id` sai** (coluna, FK e índice). `EnrollmentRecord` fica só com `careerId`, e `Trails.load` lê sempre a revisão atual. A contagem do admin (`enrollmentsByRevision`) passa a contar as matrículas da carreira e a pôr o total na revisão atual. As revisões superadas ficam com zero.
8. **Contrato da troca:** `GET /trail/careers` responde `{ careers: [...] }`. `POST /trail/switch` responde 200 com o corpo de `GET /trail`. Ambos dão 409 `onboarding_required` para quem não tem matrícula. Carreira desconhecida, despublicada ou sem revisão vigente dá 404 `career_not_found`. A carreira ativa continua na lista mesmo despublicada, só para quem está nela.
9. **Invalidação no web depois da troca:** `queryClient.invalidateQueries()` sem filtro, porque a troca muda quase toda tela autenticada (shell, trilha, etapa, perfil, ranking, salas, álbum, IA).
10. **Exportação no admin:** botão "Baixar JSON do rascunho" no diálogo de importação. Ele baixa os valores atuais do formulário, que já trazem os `originId` da revisão de base.

Além disso, o `source_id` de `xp_events` de tarefa e de etapa passa a ser o lineage, então o pagamento é idempotente entre revisões (tarefa que muda de etapa, ou etapa reaberta, não paga de novo). A troca é uma atualização de `career_id` na matrícula, que continua sendo uma por pessoa, serializada por `lockFor(tx, 'trail-switch:<userId>')`.

## Consequências

- Quem volta para uma carreira retoma de onde parou, mesmo que ela tenha mudado de revisão no intervalo.
- Etapa e trilha podem reabrir quando uma revisão acrescenta tarefa. A figurinha `trail-complete` já desbloqueada continua.
- Id de etapa ou tarefa superado dá 404 (`stage_not_found`, `task_not_found`) e nada é gravado; o web volta para a trilha.
- Mudar as perguntas de uma tarefa não reabre a tarefa, porque o progresso é por lineage e não por conteúdo.
- XP já pago de uma tarefa removida permanece; a tarefa só some da trilha.
- Carreiras com mais de uma revisão antes desta entrega começam do zero de lineage: o backfill dá `lineage_id = id` a todas as linhas, então o progresso feito em uma revisão antiga não casa com a revisão vigente. A pessoa que estava presa a uma revisão superada vê a trilha vigente sem as tarefas dela concluídas, e o XP já pago fica como está. O número de carreiras afetadas depende do banco de produção e deve ser conferido antes de aplicar a migração (`select career_id, count(*) from catalog_revisions group by career_id having count(*) > 1`); esta contagem não foi feita no ambiente local de desenvolvimento por falta de banco.
- A migração `drop_enrollment_revision` é irreversível para quem dependia da revisão fixada; aplique-a junto com a API que não lê mais a coluna.
