# Nortly: pendências do backlog e troca de trilha

Data: 2026-10-26. Status: rascunho para aprovação do dono. Fonte: `docs/backlog.md` (auditado nesta data contra o código; parte dele estava desatualizada).

Caminhos `src/...` sem prefixo são do `nortly-api`. Caminhos do web aparecem como `web:src/...` e se referem a `/Users/devgabriel/Desktop/side-projects/nortly-web`.

## 1. Intenção

Fechar as pendências do backlog que não são infra, pagamento nem IA, e acrescentar uma funcionalidade nova: trocar de trilha depois do onboarding. Parte do que entra é obrigatória antes de abrir a produção ao público (rate limit, purga de refresh tokens, cache do `AuthGuard`). O resto são telas e rotas que o web já promete e não entrega (redefinir senha, bio do mentor, perfil público de quem não é mentor) e dois bugs latentes (`Promise.all` sobre o mesmo `Tx`, avatar sem lock).

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**

- Trocar de trilha escolhendo direto de uma lista de carreiras publicadas, sem perder nada.
- Fluxo completo de redefinir senha: API e tela.
- Mentor edita a própria bio no web.
- Perfil público de quem não é mentor, com as flags de privacidade aplicadas.
- `/trilha/concluida` com trilha inacabada para de mostrar "Sem conexão".
- Rate limit, purga de `refresh_tokens` e cache de status da conta no `AuthGuard`.
- Nenhuma consulta concorrente dentro do mesmo `Tx`; `Avatars.replace` seguro sob PUTs concorrentes.
- Seed do catálogo respeitando os tetos de publicação.
- `docs/backlog.md` atualizado: o que foi feito sai, o que já estava pronto é marcado.

**Não-objetivos**

- Infra: CI/CD, OpenTelemetry, campo `ip` no log, CDN e URL assinada de avatar, redimensionamento de avatar no servidor, fila de jobs, verificação dos jobs pelo `croner`.
- Pagamento: gateway, renovação após parada, índice `[endedAt, renewsAt]`, reembolso, Pix.
- IA real e os demais adapters reais (OAuth, e-mail, push, LinkedIn/GitHub).
- Conteúdo real do catálogo: é um trabalho separado, que o dono já está tocando via importação no admin.
- App mobile (`nortly-app`): roda só em mock e fica fora.
- Moderação de denúncias: já está pronta (módulo `moderation` e `web:admin/src/features/moderation`). Só marcar no backlog.
- Notificações de mentoria: já disparam nas duas decisões (`mentorship-decisions.ts:221`, `mentor-trail-decisions.ts:180`). Ver 4.8.
- Paginação de trilha, etapa e tarefa. Ver 4.10.

**Anti-objetivos**

- Trocar de trilha e perder progresso, XP, streak ou figurinha, inclusive ao voltar para uma trilha antiga que ganhou revisão nova.
- Alguém preso numa versão desatualizada de uma carreira.
- XP pago duas vezes pela mesma tarefa ou etapa por causa de uma revisão nova.
- Rate limit que bloqueia o usuário legítimo em uso normal, ou que enxerga o IP do Caddy em vez do cliente.
- Cache de status que deixa uma sanção ou um fechamento de conta sem efeito na chamada seguinte.
- Regra de negócio no web: a lista de carreiras, o progresso por carreira e a validação da troca vêm da API.

## 3. Decisões do dono

| Tema                     | Decisão                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Escopo                   | Tudo do backlog menos infra, pagamento e IA, mais a troca de trilha                                            |
| Progresso na troca       | Mantém tudo: XP, nível, streak, figurinhas, tentativas                                                         |
| Escolha da nova trilha   | Direto de uma lista de carreiras publicadas, sem refazer o quiz de descoberta                                  |
| Volta para trilha antiga | Retoma de onde parou                                                                                           |
| Revisão nova de carreira | Todos veem na hora. Progresso mesclado: tarefa que continua fica feita, tarefa removida sai, tarefa nova entra |
| Conteúdo do catálogo     | Fora: trabalho separado                                                                                        |
| Clientes                 | Só o web e a API; mobile fora                                                                                  |
| Mock do web              | O do aluno é excluído, sem suportar as novidades                                                               |

## 4. Desenho

### 4.1 Troca de trilha

A troca depende de uma mudança de base: todo mundo passa a seguir a revisão atual da carreira, com o progresso reaproveitado por identidade estável de etapa e tarefa. Ela vem primeiro (4.1.0), e a troca em si fica simples em cima dela.

#### 4.1.0 Progresso que acompanha a revisão atual (merge)

**Problema.** Hoje a matrícula fixa uma `revision_id`, e quem já está numa trilha nunca vê a revisão nova (teste `trail-revision.int.test.ts:28`, "keeps the enrolled revision after a newer one is published"). Além disso, cada revisão cria etapas e tarefas com ids novos (`src/content/domain/materialize.ts:100,110,125`), e tentativas, `xp_events` (`complete-task.use-case.ts:100,113`) e figurinhas são ligados a esses ids. Sem identidade estável, seguir a revisão nova zeraria a posição de todo mundo.

**Decisão do dono.** Quando uma carreira ganha revisão nova, todos os matriculados nela passam a ver a revisão nova na hora, e o progresso é mesclado:

- Tarefa que continua na revisão nova: mantém o estado (feita continua feita).
- Tarefa removida: sai da trilha.
- Tarefa nova: entra como não feita.

**Identidade estável (lineage).** Etapas e tarefas ganham uma coluna `lineage_id`. Metade disso já existe: o rascunho do admin carrega `originId` em etapa e tarefa (`src/content/domain/revision-to-draft.ts:51,55`), e o admin orienta a preservar esse campo (`web:admin/src/features/trails/i18n/draft-pt-br.ts:45`). Hoje o `materializeDocument` descarta esse dado. Passa a funcionar assim:

- Item com `originId` que aponta para uma etapa ou tarefa da revisão de base herda o `lineage_id` dela.
- Item sem `originId`, ou com `originId` desconhecido, ganha `lineage_id` novo (igual ao próprio id).
- Na migração, as linhas existentes recebem `lineage_id = id` (chamada minha). Revisões que já foram publicadas sem lineage não têm como ser reconstruídas e começam do zero nesse ponto. O builder confere quantas revisões publicadas além da primeira existem no banco local e registra o efeito no ADR.

**`originId` obrigatório (decisão do dono).** Num rascunho ou importação JSON de carreira que já tem revisão publicada, toda etapa e toda tarefa precisa declarar `originId`. O valor é o id do item na revisão de base, ou `null` para item novo (a forma explícita com `null` é chamada minha: separa "item novo" de "esqueci o campo"). A publicação recusa com 422 quando falta a chave ou quando um `originId` não existe na revisão de base, listando os caminhos nos issues do `publishIssues`. A primeira revisão de uma carreira não exige o campo. O admin passa a explicar isso no template de importação (`web:admin/src/features/trails/domain/import-template.ts`), no schema (`import.schema.ts`) e no texto de ajuda (`draft-pt-br.ts:45`). O admin também ganha uma forma de exportar o JSON da revisão atual já com os `originId`, para servir de ponto de partida (chamada minha). Se essa exportação já existir, só confere.

**Regras do merge**

- **A trilha sempre lê a revisão atual da carreira** (`careers.current_revision_id`). A matrícula deixa de fixar revisão. A coluna `revision_id` sai ou fica sem uso, a critério do builder. O teste citado acima é invertido.
- **Tarefa feita, por lineage.** Uma tarefa conta como feita se existe tentativa aprovada para qualquer tarefa com o mesmo `lineage_id`. O mesmo vale para o estado de etapa (aberta, atual, fechada), que sai das tarefas da revisão atual.
- **Pergunta alterada não reabre tarefa** (chamada minha). Mudar perguntas, texto ou XP de uma tarefa que mantém o lineage não muda o fato de ela estar feita. A identidade é da tarefa, não das perguntas.
- **XP nunca paga duas vezes pelo mesmo item.** O `source_id` de `xp_events` para tarefa e etapa passa a ser o `lineage_id`. Com o backfill `lineage_id = id`, os eventos já gravados continuam batendo. Concluir de novo uma tarefa equivalente numa revisão nova, ou fechar de novo uma etapa que reabriu, não paga XP nem bônus de novo.
- **O que já foi ganho fica** (ADR 0002, append-only). XP de tarefa removida, figurinhas já desbloqueadas e streak não mudam.
- **Etapa ou trilha pode reabrir.** Se entra uma tarefa nova numa etapa fechada, a etapa volta a ter pendência, e a "etapa atual" pode voltar para trás. Trilha concluída que ganha tarefa nova volta a ficar incompleta, mas a figurinha de trilha concluída continua no álbum.
- **Ids antigos.** `GET /stages/:stageId`, `GET /tasks/:taskId` e a conclusão de tarefa com id de revisão superada respondem 404 (`stage_not_found` ou `task_not_found`). O web, ao receber esse 404 numa etapa ou tarefa, volta para a trilha em vez de mostrar erro (chamada minha). As figurinhas e os demais fatos que hoje guardam id de etapa ou tarefa passam a usar o lineage, ou fazem a ponte por ele. O builder varre `sticker_unlocks`, `xp_events`, `task_attempts` e `recommendation_feedback`.
- **Sem custo novo de leitura relevante.** O estado da trilha junta as tentativas da pessoa com as tarefas da revisão atual por `lineage_id`, num join no repositório de tentativas.

#### 4.1.1 Troca de trilha

**Regra.** Uma matrícula ativa por pessoa, como hoje (`trail_enrollments` com `user_id` como chave). Trocar só muda a `career_id`. Como o progresso sai das tentativas por lineage contra a revisão atual, a pessoa que volta para uma carreira antiga retoma de onde parou, já com o merge da revisão nova aplicado. Não é preciso guardar uma matrícula por carreira (chamada minha, mais simples que a ideia anterior de várias matrículas com revisão fixada).

**Invariantes**

- Toda pessoa com onboarding concluído tem exatamente uma matrícula.
- Todo consumidor atual (lista em 4.1.2) continua lendo "a trilha da pessoa", sem mudar a própria lógica.
- Troca concorrente do mesmo usuário é serializada por `lockFor` (`src/database/advisory-lock.ts`).
- Trocar não grava XP, dia de estudo nem figurinha.

**API**

- `GET /trail/careers`: carreiras publicadas em ordem de `position`, cada uma com `{ id, name, summary, totalStages, completedStages, active }`. `completedStages` sai das tentativas da pessoa contra a revisão atual daquela carreira, por lineage (zero se ela nunca fez nada ali). Carreiras não publicadas não aparecem.
- `POST /trail/switch` com `{ careerId }`: 404 `career_not_found` se a carreira não existe ou não está publicada; 409 `onboarding_required` se a pessoa não concluiu o onboarding; trocar para a carreira já ativa é idempotente e devolve 200 com o estado atual. A resposta é o mesmo corpo de `GET /trail` da nova trilha ativa.

**Carreira despublicada.** Se a carreira atual da pessoa for despublicada, ela continua nela (comportamento atual), e a carreira aparece na lista só para ela, marcada como `active`. Depois de sair dessa carreira, a pessoa não volta para ela enquanto ela estiver despublicada (chamada minha). As tentativas ficam guardadas, e o progresso reaparece se a carreira voltar.

#### 4.1.2 Consumidores da matrícula

Todos passam a ver a carreira atual depois da troca. Nenhum precisa de lógica nova, mas cada um precisa de teste cobrindo "depois da troca":

- `shell`: `get-shell-summary.use-case.ts:43`, e a sala sugerida (`rooms.pickForSummary`) segue a carreira ativa.
- `rooms`: `room-facts.ts:73-79` prioriza salas da carreira ativa.
- `ranking`: `get-weekly-ranking.use-case.ts:29` (só `nextTaskXp`; o quadro é XP global e não muda).
- `album`: `album-builder.ts:58`. **Requisito:** figurinhas ganhas na trilha anterior continuam no álbum depois da troca. O builder confere se o álbum lê `sticker_unlocks` ou recalcula do estado da trilha ativa; se recalcular, corrige para não esconder figurinhas já desbloqueadas.
- `profile`: `get-profile.use-case.ts:41` (`careerName`) e `update-about.use-case.ts:17`.
- Identidade pública e comunidade: `prisma-public-identity.repository.ts:17,24`, `community/authors.ts:31`, `community/mentor-views.ts:55`. Posts antigos guardam a própria tag; só a identidade passa a mostrar a carreira ativa.
- `ai-tools`: `start-interview.use-case.ts:28-32` sorteia perguntas da carreira ativa.
- Admin: `prisma-catalog-admin.repository.ts:80` conta matrículas por revisão. Com o merge, passa a contar matrículas por carreira, e todas estão na revisão atual.
- `onboarding` e `register` continuam criando a matrícula.
- `notifications` (`prisma-reminder-audience.repository.ts:19`) e `auth` (`prisma-user-directory.repository.ts:91`) leem a matrícula. Continuam funcionando, já que segue uma matrícula por pessoa, mas entram na varredura se usarem `revision_id`.
- O builder faz uma varredura final por `trail_enrollments`, `enrollment`, `TrailEnrollment` e `revisionId` em `src/` para pegar qualquer leitor que esta lista não tenha.

#### 4.1.3 Web

- Rota nova `/trilha/trocar` dentro de `_app`. Lista as carreiras de `GET /trail/careers` em cartões: nome, resumo, progresso `completedStages/totalStages` quando houver matrícula, selo "Trilha atual" na ativa.
- Escolher uma carreira abre uma confirmação. O texto deixa claro que nada se perde e que dá para voltar. Confirmar chama `POST /trail/switch`, invalida as queries de shell, trilha, etapa, perfil, ranking, salas e álbum, e leva para a trilha.
- Entradas para a rota: um link "Trocar de trilha" no `StageBanner` da página da trilha (`web:src/features/trail/pages/trail-page.tsx:51`) e no chip de carreira do perfil (`web:src/features/profile/components/profile-identity-card.tsx:61`).
- Não existe prancha no `design-source` para essa tela. O builder segue as regras visuais v0.3 do `CLAUDE.md` do web e reaproveita o cartão de carreira do onboarding se ele servir.

### 4.2 Redefinir senha

**API.** `POST /auth/password/reset`, público, com `{ token, password }`:

- O token é o mesmo que `RequestPasswordResetUseCase` já gera e manda no link `${APP_URL}/redefinir-senha?token=...`. Busca por `hashToken(token)`.
- Token inexistente, já usado (`usedAt` preenchido) ou expirado: 422 `reset_token_invalid`, sempre com a mesma mensagem, sem dizer qual dos três aconteceu.
- Senha validada pela mesma regra do cadastro.
- Na mesma transação: grava o novo hash, marca o token como usado (`usedAt` pelo `Clock`), invalida os outros tokens de reset abertos da pessoa, revoga todas as famílias de refresh token e grava `passwordChangedAt` pelo `Clock`, nunca por `new Date()`.
- Access tokens já emitidos também morrem (chamada minha, por segurança). O `AuthGuard` passa a recusar com 401 o JWT cujo `iat` é anterior a `passwordChangedAt`. Para isso o `passwordChangedAt` entra no estado que o guard já lê (`AccessState`), e o reset invalida a entrada da pessoa no cache de 4.9. Por isso o 4.9 vem antes ou junto do 4.2 na ordem das tarefas.
- Responde 204. Não abre sessão.

**Web.** Rota pública `/redefinir-senha` (fora de `_app`, como `esqueci-senha`). Lê o `token` da query, pede nova senha e a confirmação, chama a API. Em sucesso, vai para `/entrar` com um aviso de senha redefinida. Em `reset_token_invalid`, mostra o erro com um link para `/esqueci-senha`. Sem token na URL, mostra direto esse mesmo estado.

### 4.3 Bio do mentor

**API.** `PATCH /profile/mentor-bio` com `{ bio }`. Só pessoa com mentoria `verified` (403 `not_a_mentor` para os demais). Bio com trim, de 1 a 600 caracteres (teto é chamada minha). Grava pelo `MentorshipRepository.setBio`, que hoje só o seed usa, chamado através de um helper exportado no `index.ts` do `mentorship` (o `profile` não importa repositório de outro módulo). Se o desenho de módulos pedir, a rota fica no módulo `mentorship` em vez do `profile`; o caminho HTTP continua o mesmo.

**Web.** Campo de bio na área de mentoria do perfil (`/perfil/mentoria`), visível só para mentor verificado, com contador de caracteres. O perfil público do mentor já exibe `mentor.bio`.

### 4.4 Perfil público de quem não é mentor

Hoje `personProfileSchema` (`src/community/dtos/people.dto.ts:23-26`) só tem `private { id, name }` e `public { mentor }`, e `get-person.use-case.ts` devolve `private` para qualquer pessoa que não é mentora.

**Regras de visibilidade: as que já valem, sem mudança.** Seguem a ADR 0003 e `src/profile/domain/privacy.ts:48`:

- Quem a pessoa vê bloqueou responde 404 `person_not_found`, como hoje.
- O bloqueio é de mão única: ser bloqueado por alguém não esconde nada de quem bloqueou.
- `showAvatar` desligado deixa o perfil inteiro `private` (`profileVisible = isOwner || showAvatar`). Isso vale para mentor e para não mentor, e é o que o toggle "Foto e perfil público" do web promete.

**Contrato novo (chamada minha).** Três variantes discriminadas por `visibility`:

- `private`: `{ id, name }`, quando `showAvatar` está desligado.
- `mentor`: `{ mentor }`, com o mesmo formato de hoje, para mentor verificado com perfil visível.
- `person`: `{ person: { id, name, avatarUrl, careerId, title, level, streakDays, stickers, links } }`, para quem não é mentor e tem perfil visível. Cada campo vem nulo ou vazio quando a flag correspondente (`showCareer`, `showJobTitle`, `showLevelStreak`, `showStickers`, `showLinkedin`, `showGithub`) está desligada.

`stickers` traz as figurinhas desbloqueadas no formato que o álbum já usa. Essa é uma quebra de contrato com o web, e os dois mudam juntos. Toda a montagem passa pelo `PublicProfiles`, conforme a ADR 0003, e o teste de varredura de privacidade cobre a variante nova.

**Web.** `/pessoas/$personId` renderiza a variante `person` seguindo a prancha `web:design-source/web/perfil-de-outra-pessoa.png`, sem os blocos exclusivos de mentor.

### 4.5 `/trilha/concluida` com trilha inacabada

A API responde 409 `trail_not_completed` (`get-trail-completion.use-case.ts:18`), mas o web trata qualquer erro como offline. A correção é no web: com 409 `trail_not_completed`, o loader da rota (`web:src/routes/_app/trilha.concluida.tsx`) redireciona para a trilha (`/`). Os outros erros continuam no StatePanel de offline.

### 4.6 Rate limit

`@fastify/rate-limit` registrado com `global: false`, com limite por rota. A chave é `req.ip`, que já sai certo porque o `trustProxy` está ligado. O store fica em memória, porque hoje há uma instância só. Store compartilhado para várias instâncias é infra e fica fora.

Limites (chamada minha, por IP):

| Rota                         | Limite               |
| ---------------------------- | -------------------- |
| `POST /auth/login`           | 10 por minuto        |
| `POST /auth/password/forgot` | 5 a cada 15 minutos  |
| `POST /auth/password/reset`  | 10 a cada 15 minutos |
| `POST /onboarding/register`  | 10 por hora          |
| Upload de avatar             | 20 por hora          |
| Callbacks de OAuth           | 30 por minuto        |

Estourar o limite dá 429 no formato do `HttpExceptionFilter` (`{ code: 'rate_limited', message }`), com `Retry-After`. Os limites ficam em `src/config/` como constantes, não como env. Nos testes de integração, o limite precisa ser ajustável ou zerado entre os casos para não deixar a suíte instável.

### 4.7 Purga de `refresh_tokens`

Job diário novo em `src/jobs/scheduled-jobs.ts`, no padrão dos outros, que apaga as linhas de `refresh_tokens` com `expires_at < agora`. Linhas revogadas e ainda não expiradas ficam, porque são elas que permitem detectar reuso de uma família, e apagar cedo trocaria o 401 `refresh_token_reused` por um token simplesmente desconhecido. Apaga em lotes para não segurar um lock longo. Data sempre pelo `Clock`.

### 4.8 Notificações de mentoria

Não há o que construir. As duas decisões já notificam com `preference: null`, o que está certo: decisão sobre a própria candidatura ou trilha de mentor é transacional e não deve ser silenciada. A preferência `mentors` existe na API e o web já a esconde (`web:src/features/profile/components/preferences-card.tsx:10`). Só o backlog é atualizado com essa conclusão.

### 4.9 Cache de status da conta no `AuthGuard`

Hoje `auth.guard.ts:31` consulta `AccountStatus` em toda requisição autenticada.

- Cache em memória por `userId`, com TTL de 30 s, atrás de uma interface no módulo `auth`, para dar para trocar depois.
- Fechar conta e aplicar ou retirar sanção invalidam a entrada da pessoa na mesma instância, na mesma chamada. Com uma instância só, isso dá efeito imediato. A ADR 0005 exige isso para sanções.
- Rotas `@Staff` não usam o cache.
- Atualizar a ADR 0003: o fechamento continua imediato na instância que o processa e pode levar até 30 s nas outras quando houver mais de uma.
- O relógio do TTL vem do `Clock`.

### 4.10 Tetos de catálogo

Os tetos de publicação já existem: 1 a 12 etapas e 1 a 8 tarefas por etapa (`src/config/catalog-rules.ts`, aplicados em `src/content/domain/publishable.ts`). Falta o seed passar pela mesma checagem: o `db:seed:catalog` falha com a lista de problemas se alguma carreira violar as regras de publicação. Com 12 × 8 como teto, a trilha não chega a um tamanho que exija paginação nem virtualização, então as duas ficam fora (decisão registrada no backlog).

### 4.11 `Promise.all` sobre o mesmo `Tx`

São 28 lugares (lista completa na auditoria: helpers e use-cases em `account`, `admin`, `ai-tools`, `album`, `community`, `mentorship`, `onboarding`, `profile`, `progress`, `rooms`, `shell` e `staff`, e repositórios em `content`, `profile`, `notifications` e `moderation`). Todos viram `await` em série quando as chamadas compartilham o `Tx`. `Promise.all` fora de transação (o fetch de OAuth e o `seed-catalog`) fica como está.

**Trava contra regressão (chamada minha).** O setup dos testes de integração passa a falhar quando o `pg` emitir o aviso `Calling client.query() when the client is already executing a query`.

### 4.12 Lock em `Avatars.replace`

`src/profile/avatars.ts:33-44` passa a rodar sob `lockFor(userId)`: lê a chave antiga, grava o objeto novo, salva a chave e só depois do commit apaga o objeto antigo. Dois PUTs concorrentes terminam com uma chave válida e nenhum objeto órfão. Teste de integração com dois uploads em paralelo.

### 4.13 Verificação no navegador

O que o Plano 4 não cobriu e o que esta entrega muda: `/trilha/concluida` com trilha concluída de verdade, a troca de trilha de ida e volta, `/redefinir-senha`, a bio do mentor e o perfil de outra pessoa. Cada um em desktop e mobile, e em tema escuro se o web tiver um. A verificação usa `node scripts/shoot-route.ts` contra a API real com o seed.

### 4.14 Remoção do mock do web do aluno

Decisão do dono: o mock do web do aluno sai, e o web passa a rodar só contra a API real.

- Sai `web:src/mocks/` inteiro, `web:src/app/enable-mocking.ts`, o script `dev:mock` e o ramo `VITE_API_MOCK` de `web:src/shared/lib/env.ts` e do bootstrap.
- `design:shoot`, `design:compare` e `scripts/shoot-route.ts` passam a rodar contra `npm run dev` com a API local e o seed. O `CLAUDE.md` do web é atualizado: comandos, login de demo e a instrução de zerar o mock.
- O admin fica como está (chamada minha): `web:admin/src/mocks`, `dev:admin:mock` e `build:admin:mock` continuam. Por isso o pacote `msw` e o `public/mockServiceWorker.js` só saem se o builder confirmar que o admin não depende deles.
- Essa remoção vem antes das telas novas, para elas não precisarem de handler de mock.

## 5. Restrições

- Todas as regras do `CLAUDE.md` da API (receita de módulo, camadas, sem comentários, 250 linhas por arquivo, `AppError`, zod, `Clock`, ULID, Prisma só na camada de dados) e do `CLAUDE.md` do web (camadas `app → routes → features → shared`, regras visuais v0.3, i18n pt-BR).
- A definição de pronto é `npm run check` verde nos dois repositórios.
- Toda migração tem que rodar sobre os dados existentes.
- Commits em Conventional Commits.

## 6. Documentação

- ADR 0006 nova: lineage de etapa e tarefa, matrícula seguindo a revisão atual, regras do merge, XP por lineage e troca de trilha. A ADR 0002 ganha uma nota apontando para ela.
- ADR 0003: nota sobre o cache de status (4.9).
- `CLAUDE.md` da API: rotas e o job novos.
- `docs/backlog.md`: tira o que foi feito, marca moderação e notificações como prontas e registra as decisões de 4.8 e 4.10.

## 7. Pronto quando

- `npm run check` verde na API e no web.
- Cada rota nova tem teste de integração, e cada use-case novo tem teste unitário.
- A verificação de 4.13 foi feita, com screenshots.
- Teste de integração da troca: uma pessoa troca de trilha, avança, volta para a trilha antiga depois que ela ganhou uma revisão nova e retoma de onde parou, com XP, streak e figurinhas intactos.
- Teste de integração do merge: com a pessoa no meio de uma trilha, publica-se uma revisão que mantém uma tarefa feita, remove outra feita e acrescenta uma nova numa etapa já fechada. A pessoa vê a revisão nova na hora, a tarefa mantida continua feita, a removida some, a nova aparece pendente e a etapa reabre. O XP total não muda, e concluir de novo a tarefa mantida não paga XP.

## 8. Deixado para o builder

- A forma exata do modelo de matrícula, desde que a regra e os invariantes de 4.1 valham.
- Em qual módulo cada rota nova mora, respeitando as dependências permitidas e sem ciclo.
- A ordem dos planos e o corte em entregas.
- Os textos das telas novas, em pt-BR, no tom do produto.
