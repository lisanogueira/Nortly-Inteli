# Roteiros de teste manual (QA) - Nortly

## Objetivo

Validar manualmente o Nortly (API `nortly-api` e web `nortly-web`) cobrindo cada regra de negocio, codigo de erro e efeito colateral conhecidos. Cada caso e independente na medida do possivel; quando um caso depende de estado deixado por outro, a pre-condicao diz isso. Mutacoes (XP, streak, assinatura, conta) mudam o estado do banco: rode `npm run db:seed` de novo para voltar ao ponto zero sempre que a pre-condicao pedir "seed limpo".

## Preparando o ambiente

1. `docker compose up -d` (Postgres na 5432, MinIO na 9000, console do MinIO na 9001).
2. Copie `.env.example` para `.env` e gere o segredo: `JWT_SECRET=$(openssl rand -hex 32)`.
3. `npm run db:migrate`
4. `npm run db:seed` (zera e repopula o banco local).
5. `npm run dev` (API em `http://127.0.0.1:3333`, com os jobs ligados por padrao).
6. Suba o `nortly-web` (http://127.0.0.1:5180). Ele chama a API pelo proxy `/api` (o prefixo e removido).

Chamadas diretas a API usam `http://127.0.0.1:3333` sem `/api`.

## Contas do seed

Senha de todas: `nortly123`.

| Conta             | E-mail                                                                                                                                                                                       | Estado inicial                                                                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ana (demo)        | `ana@nortly.dev`                                                                                                                                                                             | Back-end, onboarding feito, telefone `+5511999990000`, etapa 3 em andamento, streak 6 (ontem contou, hoje nao), recorde 12, 11 tarefas aprovadas, analise de curriculo salva 40 dias atras (cota gratis do mes atual livre), figurinha `resume`, 1 post proprio com resposta da Carla, plano gratis |
| Admin             | `admin@nortly.dev`                                                                                                                                                                           | Role `admin`, SEM onboarding e SEM matricula (rotas que exigem trilha respondem 409 `onboarding_required`). Sem acesso ao Admin desde o Marco 1 (`/admin/*` da 401); a equipe nasce pelo `admin:bootstrap` (secao 25)                                                                               |
| Carla Menezes     | `carla@nortly.dev`                                                                                                                                                                           | Mentora verificada, LinkedIn e GitHub conectados, trilha de mentor APROVADA, assinatura PAGA (cartao 4242, 10 dias atras, renova em ~20 dias)                                                                                                                                                       |
| Rafael Lima       | `rafael@nortly.dev`                                                                                                                                                                          | Mentor verificado, trilha de mentor EM REVISAO, criador da "Sala Back-end" (agendada)                                                                                                                                                                                                               |
| Julia Prado       | `julia@nortly.dev`                                                                                                                                                                           | Mentora verificada (cloud), criadora da "Sala Cloud" (ao vivo)                                                                                                                                                                                                                                      |
| Diego Santos      | `diego@nortly.dev`                                                                                                                                                                           | Mentor verificado (dados), criador da "Sala Dados" (cheia)                                                                                                                                                                                                                                          |
| Concorrentes (20) | `bia@`, `caio@`, `duda@`, `enzo@`, `fe@`, `gui@`, `helo@`, `igor@`, `juju@`, `kaua@`, `lia@`, `mateus@`, `nina@`, `otavio@`, `paula@`, `rafa@`, `sofia@`, `teo@`, `vivi@`, `yuri@nortly.dev` | Matriculados em rotacao back-end/cloud/dados, XP nesta semana e na passada, posts, respostas e curtidas                                                                                                                                                                                             |

Mentores estao matriculados em back-end sem progresso (nivel 1, streak 0). Carreiras publicadas: `back-end` (6 etapas), `cloud` (6), `dados` (5). `front-end` NAO esta publicada (so lista de espera). Etapas do back-end: `servidores-e-apis`, `bancos-de-dados`, `autenticacao-e-seguranca`, `testes-automatizados`, `filas-e-mensageria`, `deploy-e-observabilidade`. Cada tarefa tem 3 perguntas de 3 opcoes.

Salas do seed (relativas a hora do seed): "Sala Cloud" (ao vivo, comecou 20 min antes, 4 pessoas, foco 25), "Sala Dados" (ao vivo, comecou 40 min antes, 8 pessoas = cheia, foco 50), "Sala Back-end" (agendada para 3 h depois, 2 interessados, foco 50).

Telefones do seed em uso: `+5511999990000` (Ana) e `+55119999901NN` (mentores e concorrentes).

## Observacoes gerais

- Todo erro tem o formato `{ "code": "...", "message": "...", "details": [...] }` (`details` so em validacao, com as issues do zod). Corpo ausente, JSON invalido e rota inexistente dao 4xx nesse formato, nunca 500.
- Fuso do produto: `America/Sao_Paulo` para dia de streak, semana do ranking (segunda 00:00 ate domingo 23:59), mes da cota gratis, horarios de sala e lembretes.
- As salas do seed expiram: uma sala some das listas 120 min depois do inicio. A "Sala Cloud" (comecou 20 min antes do seed) some ~100 min depois do seed; a "Sala Dados" ~80 min depois. Rode `npm run db:seed` de novo para recriar.
- Contas diferentes devem ficar em navegadores diferentes ou abas anonimas separadas (os cookies sao por navegador).
- Jobs rodam em processo por cron: renovacao de assinatura a cada 5 min; lembrete diario todo minuto; streak em risco 21:30 a 21:40; sala comecando todo minuto; expurgo de contas 03:15; entrega do `mail_outbox` todo minuto; limpeza de sessoes da equipe e de idempotencia (`admin-housekeeping`) 03:20. Os logs mostram `job_finished` / `job_failed`. Adapters de e-mail e push apenas logam no terminal da API.
- Adapters falsos: OAuth devolve a Ana; gateway de pagamento recusa so o cartao final `0002`; IA e deterministica; LinkedIn/GitHub "conectam" gerando link a partir do nome.
- Para saber o gabarito de uma tarefa, use `POST /tasks/:id/answers` (devolve `correctOptionId` por pergunta). `GET /tasks/:id` nunca mostra gabarito.
- Para manipular tempo, edite o banco (psql no Postgres local, `DATABASE_URL` do `.env`). Tabelas e colunas (confirmadas no `prisma/schema.prisma`): `users.closed_at`, `refresh_tokens.expires_at`, `study_activities.day` / `occurred_at`, `rooms.starts_at`, `room_presences.joined_at`, `mentorships.decided_at`, `ai_usages.occurred_at`, `subscriptions.renews_at` / `started_at` / `ended_at`.

## Como ler o esperado

O esperado de cada caso vem de uma fonte. A etiqueta fica logo depois de "Resultado esperado:" (ou no fim da frase que ela justifica, nos casos mistos).

- `[produto]`: regra das fontes do produto (regras v2, cobertura do MVP, arquitetura de telas). Caso `[produto]` que falha e bug.
- `[design]`: copy, estado ou elemento das pranchas de `design-source/web` e dos fundamentos visuais.
- `[web]`: comportamento verificado no codigo do `nortly-web`.
- `[codigo]`: esperado vindo so da implementacao (codigo de erro especifico, ordem de validacao, formato de resposta). Caso `[codigo]` que falha e regressao, nao violacao de regra do produto.
- `[divergencia A/B/C]`: o produto e o codigo divergem. A: decisao de produto registrada (nao abrir bug). B: pendencia documentada (registrar com evidencia). C: viola a regra do produto (abrir bug). O caso traz o esperado do produto e a linha "Comportamento atual" para o QA reconhecer o que o codigo faz hoje. A lista completa esta em "Divergencias produto x codigo".

Cookies de sessao (nomes, `Path`, validade) nao contam como regra do produto: sao `[codigo]`. Precedencia das fontes: regras v2, cobertura do MVP, arquitetura de telas, pranchas (v0.3, podem estar desatualizadas) e fundamentos visuais.

## Como chamar a API direto

Os cookies sao httpOnly; use o cookie jar do curl (`-c` grava, `-b` envia). O cookie de refresh tem `Path=/api/auth` no ambiente local, entao o curl so o reenvia em URLs que comecem com `/api/auth`: para rotas de refresh e logout use o proxy do web (`http://127.0.0.1:5180/api/auth/...`); para as demais rotas use `http://127.0.0.1:3333`.

Login salvando os cookies da Ana:

```
curl -i -c ana.jar -H 'content-type: application/json' \
  -d '{"email":"ana@nortly.dev","password":"nortly123"}' \
  http://127.0.0.1:3333/auth/login
```

Chamada autenticada usando o jar:

```
curl -i -b ana.jar http://127.0.0.1:3333/me/summary
```

Nos roteiros, `$A` = `http://127.0.0.1:3333`, `$W` = `http://127.0.0.1:5180/api` e `<conta>.jar` e o jar da conta (ex.: `ana.jar`, `admin.jar`).

---

## 1. Autenticacao e sessao

### AUTH-01 — Login com e-mail e senha corretos

**Pre-condicao:** seed limpo; deslogado.
**Passos:**

1. Abra `/entrar` no web.
2. Informe `ana@nortly.dev` e `nortly123` e envie.
   **Resultado esperado:** `[codigo]` redireciona para a Home (`/`) sem passar pelo onboarding. Via API (`POST /auth/login`): 200 com `{ user: { id, name, email, provider, onboardingCompleted: true, plan } }` e dois `Set-Cookie`: `nortly_access` (HttpOnly, Path=/, ~15 min) e `nortly_refresh` (HttpOnly, ~30 dias, Path=`/api/auth`).

### AUTH-02 — Login normaliza o e-mail (trim e minusculas)

**Pre-condicao:** seed limpo.
**Passos:**

1. `POST $A/auth/login` com `{"email":"  Ana@Nortly.DEV ","password":"nortly123"}`.
   **Resultado esperado:** `[codigo]` 200 e login da Ana (mesmo `user.id` do AUTH-01).

### AUTH-03 — Senha errada

**Pre-condicao:** seed limpo.
**Passos:**

1. No web, tente entrar com `ana@nortly.dev` e senha `errada123`.
2. Repita pela API.
   **Resultado esperado:** `[codigo]` 401 `invalid_credentials`; a tela mostra mensagem de credenciais invalidas e nenhum cookie e gravado.

### AUTH-04 — E-mail inexistente tem a mesma resposta da senha errada

**Pre-condicao:** seed limpo.
**Passos:**

1. `POST $A/auth/login` com `{"email":"ninguem@nortly.dev","password":"nortly123"}`.
2. Compare corpo e status com o AUTH-03.
   **Resultado esperado:** `[codigo]` 401 `invalid_credentials` com a mesma `message` do AUTH-03 (nao revela se o e-mail existe).

### AUTH-05 — Login com corpo invalido

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST $A/auth/login` com `{}`.
2. `POST $A/auth/login` com `{"email":"nao-e-email","password":"x"}`.
3. `POST $A/auth/login` sem corpo e outra vez com JSON quebrado (`{`).
   **Resultado esperado:** `[codigo]` 422 `invalid_body` com `details` listando as issues nos passos 1 e 2; passo 3 responde 4xx no formato `{code, message}`, nunca 500.

### AUTH-06 — Conta so OAuth nao entra por senha

**Pre-condicao:** conta criada por OAuth com dica de e-mail (ver AUTH-09), por exemplo `novo.oauth@nortly.dev`.
**Passos:**

1. `POST $A/auth/login` com esse e-mail e qualquer senha.
   **Resultado esperado:** `[codigo]` 401 `invalid_credentials`.

### AUTH-07 — Login OAuth sem e-mail entra como Ana

**Pre-condicao:** seed limpo; deslogado.
**Passos:**

1. No web, em `/entrar`, use "Entrar com Google".
2. Pela API: `POST $A/auth/oauth/github` com `{}`.
   **Resultado esperado:** `[codigo]` 200 e sessao da Ana nos dois casos (`user.email` = `ana@nortly.dev`); no web cai na Home.

### AUTH-08 — Provider OAuth invalido

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST $A/auth/oauth/facebook` com `{}`.
   **Resultado esperado:** `[codigo]` 422 `invalid_provider`.

### AUTH-09 — OAuth com dica de e-mail cria conta nova sem onboarding

**Pre-condicao:** `FAKE_OAUTH_EMAIL_HINT=true` (padrao do `.env.example`).
**Passos:**

1. `POST $A/auth/oauth/google` com `{"email":"novo.oauth@nortly.dev"}` salvando o jar.
2. `GET $A/auth/me` com o jar.
3. `GET $A/me/summary` com o jar.
   **Resultado esperado:** `[codigo]` passo 1: 200 com `user.name` = `novo.oauth` (parte antes do `@`) e `onboardingCompleted: false`. Passo 3: 409 `onboarding_required`. No web, o usuario e levado ao onboarding.

### AUTH-10 — OAuth com o mesmo provider e e-mail reencontra a mesma conta

**Pre-condicao:** AUTH-09 executado.
**Passos:**

1. Repita `POST $A/auth/oauth/google` com `{"email":"novo.oauth@nortly.dev"}`.
   **Resultado esperado:** `[codigo]` 200 com o mesmo `user.id` do AUTH-09; nenhuma conta duplicada.

### AUTH-11 — GET /auth/me sem cookie

**Pre-condicao:** nenhuma.
**Passos:**

1. `curl -i $A/auth/me` sem jar.
2. Repita com o cookie `nortly_access=lixo`.
   **Resultado esperado:** `[codigo]` 401 `unauthenticated` nos dois casos.

### AUTH-12 — Rotas protegidas exigem sessao (guard global)

**Pre-condicao:** sem cookie.
**Passos:**

1. Chame sem jar: `GET /me/summary`, `GET /trail`, `GET /ranking/weekly`, `GET /community/posts`, `GET /admin/reviews`.
   **Resultado esperado:** `[codigo]` todas 401 `unauthenticated` (inclusive a de admin).

### AUTH-13 — Refresh rotaciona o par de tokens

**Pre-condicao:** login da Ana pelo proxy: `curl -c ana.jar ... $W/auth/login`.
**Passos:**

1. Anote o valor de `nortly_refresh` do jar.
2. `curl -i -b ana.jar -c ana.jar -X POST $W/auth/refresh`.
3. Compare o novo `nortly_refresh` e `nortly_access`.
   **Resultado esperado:** `[codigo]` 200; cookies `nortly_access` e `nortly_refresh` novos, diferentes dos anteriores. `GET /auth/me` continua 200.

### AUTH-14 — Refresh sem cookie

**Pre-condicao:** nenhuma.
**Passos:**

1. `curl -i -X POST $A/auth/refresh` sem jar.
   **Resultado esperado:** `[codigo]` 401 `refresh_token_missing`.

### AUTH-15 — Refresh com token desconhecido

**Pre-condicao:** nenhuma.
**Passos:**

1. `curl -i -X POST -H 'Cookie: nortly_refresh=token-que-nao-existe' $A/auth/refresh`.
   **Resultado esperado:** `[codigo]` 401 `refresh_token_invalid`; a resposta limpa os dois cookies (`Set-Cookie` com expiracao no passado).

### AUTH-16 — Refresh expirado

**Pre-condicao:** login da Ana; anote o valor do cookie `nortly_refresh`.
**Passos:**

1. No banco, na tabela de refresh tokens, coloque a data de expiracao do token no passado (tabela `refresh_tokens`, coluna `expires_at`).
2. `curl -i -X POST -H "Cookie: nortly_refresh=<valor>" $A/auth/refresh`.
   **Resultado esperado:** `[codigo]` 401 `refresh_token_expired`.

### AUTH-17 — Reuso do refresh antigo dentro de 30 s emite token irmao

**Pre-condicao:** login da Ana; guarde o refresh original (R1).
**Passos:**

1. Faca refresh com R1 (resposta traz R2).
2. Em ate 30 s, faca refresh de novo com R1 (simula abas paralelas).
3. Use o R3 recebido em `GET /auth/me` e em um refresh.
   **Resultado esperado:** `[codigo]` passos 1 e 2 retornam 200 (o passo 2 emite um token irmao e NAO revoga a familia); R2 e R3 continuam validos.

### AUTH-18 — Reuso do refresh antigo apos 30 s revoga a familia

**Pre-condicao:** login da Ana; guarde R1; faca refresh e guarde R2.
**Passos:**

1. Aguarde mais de 30 s (janela `refreshReuseWindowMs`).
2. Faca refresh com R1.
3. Em seguida faca refresh com R2.
   **Resultado esperado:** `[codigo]` passo 2: 401 `refresh_token_reused` e cookies limpos. Passo 3: tambem 401 (a familia inteira foi revogada). O web, ao falhar o refresh, leva para `/sessao-expirada`.

### AUTH-19 — Refresh silencioso do web quando o access expira

**Pre-condicao:** Ana logada no web; para forcar, apague o cookie `nortly_access` nas ferramentas do navegador (ou espere 15 min).
**Passos:**

1. Com o cookie de acesso ausente, navegue para outra tela (ex.: `/ranking`).
   **Resultado esperado:** `[web]` a tela carrega normalmente (o web chamou `POST /auth/refresh` por baixo e repetiu a requisicao); um novo `nortly_access` aparece nos cookies; nao ha redirecionamento.

### AUTH-20 — Sessao expirada no web

**Pre-condicao:** Ana logada no web.
**Passos:**

1. Apague os cookies `nortly_access` e `nortly_refresh`.
2. Navegue para `/ranking`.
   **Resultado esperado:** `[web]` o web redireciona para `/sessao-expirada`; ao voltar a entrar, a navegacao funciona.

### AUTH-21 — Logout revoga a familia e e idempotente

**Pre-condicao:** login da Ana pelo proxy; guarde o refresh (R1).
**Passos:**

1. `curl -i -b ana.jar -c ana.jar -X POST $W/auth/logout`.
2. Repita o logout sem cookie algum: `curl -i -X POST $A/auth/logout`.
3. Tente refresh com R1 via header Cookie.
   **Resultado esperado:** `[codigo]` passos 1 e 2: 200 `{ok:true}` (rota publica) e cookies limpos. Passo 3: 401 (`refresh_token_invalid` ou `refresh_token_reused`); token revogado nunca e aceito. No web, o botao de sair leva a `/entrar`.

### AUTH-22 — Esqueci a senha: conta com senha gera e-mail no log

**Pre-condicao:** seed limpo; terminal da API visivel.
**Passos:**

1. No web, abra `/esqueci-senha` e informe `ana@nortly.dev`.
2. Observe o log da API.
3. Abra no navegador o link `redefinir-senha` do log.
   **Resultado esperado:** `[produto]` o e-mail com o link e enviado e o link abre uma tela que troca a senha.
   **Comportamento atual:** `POST /auth/password/forgot` responde 200 `{ok:true}`; o log do `LogMailer` mostra `to` = `ana@nortly.dev`, `subject` = "Redefinir sua senha no Nortly" e `text` com link `http://127.0.0.1:5180/redefinir-senha?token=...` (validade de 60 min). Nao existe endpoint que consome o token nem a rota `/redefinir-senha` no web: o link cai em "Pagina nao encontrada". `[divergencia B]` (item 5)

### AUTH-23 — Esqueci a senha nao revela se o e-mail existe

**Pre-condicao:** terminal da API visivel.
**Passos:**

1. `POST $A/auth/password/forgot` com `{"email":"ninguem@nortly.dev"}`.
2. Repita com um e-mail de conta so OAuth (AUTH-09).
   **Resultado esperado:** `[codigo]` 200 `{ok:true}` nos dois casos, identico ao AUTH-22, e NENHUM e-mail logado.

---

## 2. Onboarding e cadastro

### ONB-01 — Lista de carreiras (publica)

**Pre-condicao:** deslogado.
**Passos:**

1. `curl $A/onboarding/careers`.
2. No web abra `/onboarding` sem sessao e chegue ao passo de carreiras.
   **Resultado esperado:** `[produto]` 200 com 4 carreiras. `back-end`, `cloud` e `dados` com `published: true`, etapas e tarefas (id, title, minutes, xp). `front-end` com `published: false`, `stages: []`, `firstTask: null`; na tela aparece como "em breve" com opcao de lista de espera.

### ONB-02 — Perguntas de descoberta

**Pre-condicao:** deslogado.
**Passos:**

1. `curl $A/onboarding/discovery`.
   **Resultado esperado:** `[codigo]` 200 com 6 perguntas, cada uma com opcoes (ids estaveis).

### ONB-03 — Sugestao de carreira pela descoberta

**Pre-condicao:** deslogado.
**Passos:**

1. Responda as 6 perguntas no web (ou `POST $A/onboarding/discovery` com `{answers:[{questionId, optionId}, ...]}`).
   **Resultado esperado:** `[produto]` 200 com 2 a 3 sugestoes `{careerId, reasons[]}`, so de carreiras publicadas, ordenadas por pontuacao; cada `reasons` tem no maximo 2 rotulos. Nunca aparece `front-end`.

### ONB-04 — Descoberta com ids desconhecidos

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST $A/onboarding/discovery` com `{"answers":[{"questionId":"x","optionId":"y"}]}`.
   **Resultado esperado:** `[codigo]` 200 ainda com 2 sugestoes (respostas desconhecidas sao ignoradas, pontuacao 0).

### ONB-05 — Descoberta invalida

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST $A/onboarding/discovery` com `{"answers":"texto"}`.
2. Envie `answers` com 21 itens.
   **Resultado esperado:** `[codigo]` 422 `invalid_answers` nos dois casos (maximo 20).

### ONB-06 — Lista de espera de carreira nao publicada

**Pre-condicao:** seed limpo.
**Passos:**

1. Anonimo: `POST $A/onboarding/careers/front-end/waitlist`.
2. Logado como Ana: repita.
   **Resultado esperado:** `[produto]` 200 `{ok:true}` nos dois; anonimo NAO grava nada, logado grava a inscricao. Na tela, "Avise-me" confirma o registro.

### ONB-07 — Lista de espera: casos de erro

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST $A/onboarding/careers/back-end/waitlist`.
2. `POST $A/onboarding/careers/inexistente/waitlist`.
   **Resultado esperado:** `[codigo]` passo 1: 409 `career_published`. Passo 2: 404 `career_not_found`.

### ONB-08 — Cadastro por e-mail completo

**Pre-condicao:** e-mail `qa.novo@nortly.dev` e telefone `(11) 98888-0001` livres.
**Passos:**

1. No web abra `/cadastro`; passe pelo onboarding (apelido "QA Novo", nivel, ponto de partida, carreira `back-end`, horario de lembrete 19:30) e crie a conta com e-mail e senha de 8+ caracteres.
2. Pela API o equivalente e `POST $A/onboarding/register` com `nickname`, `phone`, `level`, `startingPoint`, `knowsGoal`, `careerId`, `reminderTime`, `discoveryAnswers`, `method:"email"`, `email`, `password`.
   **Resultado esperado:** `[produto]` 200 `{ careerId: "back-end", firstTaskId, user }` e cookies de sessao (ja logado). A primeira tarefa da trilha abre direto, com mini quiz. O telefone fica gravado como `+5511988880001` (confira em `GET /account`).
   **Comportamento atual:** a API devolve `firstTaskId`; o destino no web pode ser `/` (Home mostrando a primeira tarefa) em vez de `/tarefas/<firstTaskId>` (observar e registrar). Se for para `/`, registrar como `[divergencia B]` (item 17).

### ONB-09 — Apelido fora do limite

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST $A/onboarding/register` com `nickname` de 1 caractere.
2. Repita com 25 caracteres.
   **Resultado esperado:** `[produto]` 422 `invalid_onboarding` nos dois casos, com `details` apontando `nickname`.

### ONB-10 — Telefone invalido

**Pre-condicao:** corpo valido de cadastro.
**Passos:**

1. Envie `phone` fixo `(11) 3333-4444`.
2. Envie `phone` curto `99999`.
3. Envie `phone` mascarado valido `(11) 99999-0001`.
   **Resultado esperado:** `[codigo]` passos 1 e 2: 422 `invalid_onboarding`. Passo 3 (se o e-mail estiver livre): aceito e normalizado para `+5511999990001`.

### ONB-11 — Enums invalidos

**Pre-condicao:** corpo valido de cadastro.
**Passos:**

1. Troque `level` por `expert`.
2. Troque `startingPoint` por `x`.
3. Troque `method` por `facebook`.
4. Envie `reminderTime` `25:61`.
   **Resultado esperado:** `[codigo]` 422 `invalid_onboarding` em cada tentativa, com `details`. `reminderTime: null` e aceito.

### ONB-12 — E-mail invalido ou senha curta

**Pre-condicao:** corpo valido de cadastro com `method:"email"`.
**Passos:**

1. Envie `email: "abc"`.
2. Envie senha `1234567` (7 caracteres).
   **Resultado esperado:** `[produto]` 422 `invalid_account` nos dois casos; no web a tela do passo de conta mostra o erro e nao cria usuario.

### ONB-13 — E-mail ja cadastrado (comparacao normalizada)

**Pre-condicao:** seed limpo.
**Passos:**

1. Cadastre com e-mail ` ANA@nortly.dev` e telefone livre.
   **Resultado esperado:** `[codigo]` 409 `email_taken`; nenhum usuario novo criado.

### ONB-14 — Telefone ja usado

**Pre-condicao:** seed limpo.
**Passos:**

1. Cadastre com e-mail livre e telefone `(11) 99999-0000` (o da Ana).
   **Resultado esperado:** `[codigo]` 409 `phone_taken`.

### ONB-15 — Carreira nao publicada ou inexistente no cadastro

**Pre-condicao:** corpo valido de cadastro.
**Passos:**

1. Envie `careerId: "front-end"`.
2. Envie `careerId: "inexistente"`.
   **Resultado esperado:** `[produto]` 422 `career_unavailable` nos dois casos.

### ONB-16 — Cadastro por Google/GitHub sem e-mail cai na Ana

**Pre-condicao:** deslogado.
**Passos:**

1. `POST $A/onboarding/register` com corpo valido e `method:"google"`, sem `email`, salvando o jar.
2. `GET $A/auth/me` com o jar.
   **Resultado esperado:** `[codigo]` 200 com a trilha atual da Ana e login como Ana; nada novo e criado e o onboarding da Ana nao e refeito.

### ONB-17 — Cadastro por GitHub com dica de e-mail cria conta e aplica onboarding

**Pre-condicao:** `FAKE_OAUTH_EMAIL_HINT=true`; e-mail `qa.gh@nortly.dev` livre.
**Passos:**

1. `POST $A/onboarding/register` com `method:"github"`, `email:"qa.gh@nortly.dev"` e telefone livre.
2. `GET $A/me/summary` com o jar.
   **Resultado esperado:** `[codigo]` 200 com `firstTaskId`; summary 200 com a carreira escolhida. Com `email:"invalido"`: 422 `invalid_account`.

### ONB-18 — Completar onboarding de quem entrou por OAuth

**Pre-condicao:** usuario do AUTH-09 logado, sem onboarding.
**Passos:**

1. `POST $A/onboarding/complete` com corpo valido (`careerId` publicada, telefone livre).
2. `GET $A/me/summary`.
3. Repita o passo 1.
   **Resultado esperado:** `[codigo]` passo 1: 200 com a trilha; passo 2: 200; passo 3: 409 `onboarding_completed`.

### ONB-19 — Rotas que exigem onboarding bloqueiam o admin

**Pre-condicao:** login como `admin@nortly.dev`.
**Passos:**

1. Chame `GET /me/summary`, `GET /trail`, `GET /profile`, `GET /ranking/weekly`, `POST /ai/interviews`.
   **Resultado esperado:** `[codigo]` todas 409 `onboarding_required`.

### ONB-20 — Mentor ja chega com trilha

**Pre-condicao:** seed limpo.
**Passos:**

1. Logue como `rafael@nortly.dev`.
2. `GET $A/me/summary` e `GET $A/trail`.
   **Resultado esperado:** `[codigo]` 200; carreira back-end, `xp.total` 0, nivel 1, `streak.current` 0, etapa 1 com a primeira tarefa `current` (mentores nao tem progresso).

---

## 3. Trilha e tarefas

### TRL-01 — Home e trilha da Ana

**Pre-condicao:** seed limpo; login como Ana.
**Passos:**

1. Abra a Home (`/`).
2. `GET $A/trail` com `ana.jar`.
   **Resultado esperado:** `[produto]` 200. `career` = back-end; `stage` = etapa 3 (`autenticacao-e-seguranca`) com `index`, `total: 6`, `tasksDone`, `tasksTotal`; `nextStage` = `{index: 4, bonusXp: 50}`; `tasks[]` da etapa atual em que so a primeira nao aprovada e `current`, as aprovadas `done` e as seguintes `locked`. A Home mostra a mesma etapa e a proxima tarefa.

### TRL-02 — Sequencia de tarefas: so a primeira nao aprovada abre

**Pre-condicao:** seed limpo; login como Ana.
**Passos:**

1. Em `GET /trail`, anote o `id` da tarefa `current` (T1) e de uma `locked` (T2).
2. `GET $A/tasks/<T2>`.
3. `GET $A/tasks/<T1>`.
   **Resultado esperado:** `[produto]` passo 2: 409 `task_locked`. Passo 3: 200.

### TRL-03 — Tarefa sem gabarito

**Pre-condicao:** TRL-02.
**Passos:**

1. `GET $A/tasks/<T1>` e inspecione o JSON inteiro.
   **Resultado esperado:** `[codigo]` `questions[]` com 3 itens `{id, prompt, options[{id,label}]}` (3 opcoes cada), `passingScore: 2`, `status`, `reading[]`, `mentorName`. Nenhum campo `correctOptionId` em lugar algum.

### TRL-04 — Tarefa inexistente ou de outra carreira

**Pre-condicao:** login como Ana (back-end).
**Passos:**

1. `GET $A/tasks/id-que-nao-existe`.
2. Pegue o id de uma tarefa de `cloud` em `GET /onboarding/careers` e chame `GET $A/tasks/<id>`.
   **Resultado esperado:** `[codigo]` 404 `task_not_found` nos dois casos.

### TRL-05 — Checar uma resposta isolada

**Pre-condicao:** TRL-02.
**Passos:**

1. `POST $A/tasks/<T1>/answers` com `{"questionId":"<q1>","optionId":"<qualquer opcao>"}`.
2. Repita com a opcao devolvida em `correctOptionId`.
3. Confira `GET /progress`.
   **Resultado esperado:** `[produto]` 200 `{correct, correctOptionId, explanation}`; no passo 2 `correct: true`. Nada e gravado: XP, historico e tentativas permanecem iguais. No web, a tarefa mostra o feedback por pergunta.

### TRL-06 — Checagem de resposta invalida

**Pre-condicao:** TRL-02.
**Passos:**

1. `POST /tasks/<T1>/answers` com `questionId` inexistente.
2. Com `questionId` valido e `optionId` de outra pergunta/inexistente.
3. `POST /tasks/<T2>/answers` (tarefa `locked`).
   **Resultado esperado:** `[codigo]` passo 1: 422 `question_not_found`. Passo 2: 422 `option_not_found`. Passo 3: 409 `task_locked`.

### TRL-07 — Reprovar com 0 ou 1 acerto

**Pre-condicao:** seed limpo; Ana; gabarito levantado via TRL-05.
**Passos:**

1. `POST $A/tasks/<T1>/complete` com 3 respostas erradas.
2. Repita com 1 certa e 2 erradas.
3. `GET /trail`.
   **Resultado esperado:** `[produto]` 200 `passed:false`, `correctCount` 0 e depois 1, `total:3`, `passingScore:2`, `xpEarned:0`, `bonusXp:0`, `nextTaskId:null`, `streakCounted:false`. Em `/trail`, `T1` continua `current` com `failedLastAttempt:true`. XP total e streak inalterados. Tentativas ilimitadas.

### TRL-08 — Aprovar com exatamente 2 acertos

**Pre-condicao:** seed limpo; Ana; hoje ainda nao contou estudo.
**Passos:**

1. `POST /tasks/<T1>/complete` com 2 corretas e 1 errada.
   **Resultado esperado:** `[produto]` 200 `passed:true`, `correctCount:2`, `xpEarned` entre 30 e 60 (o XP da tarefa), `nextTaskId` = proxima tarefa, `streakCounted:true`, `streakDays:7`, `bonusXp` incluindo 100 (bonus de 7 dias). `failedLastAttempt` volta a `false`.

### TRL-09 — Aprovar com 3 acertos

**Pre-condicao:** tarefa seguinte (`current`) disponivel.
**Passos:**

1. `POST /tasks/<proxima>/complete` com as 3 corretas.
   **Resultado esperado:** `[produto]` `passed:true`, `correctCount:3`, `xpEarned` = XP da tarefa; `streakCounted:false` (dia ja contado), `bonusXp:0` se nao fechou a etapa. A figurinha `first-try` ja estava desbloqueada na Ana (ver ALB).

### TRL-10 — Conclusao com respostas faltando, sobrando ou duplicadas

**Pre-condicao:** tarefa `current`.
**Passos:**

1. `POST /tasks/<T>/complete` com 2 respostas.
2. Com 4 respostas.
3. Com 3 respostas e a mesma `questionId` duas vezes.
4. Com `questionId` inexistente.
5. Com 21 respostas.
   **Resultado esperado:** `[codigo]` 422 `invalid_answers` nos cinco casos; nenhuma tentativa gravada.

### TRL-11 — Refazer tarefa ja aprovada

**Pre-condicao:** TRL-08 executado; guarde XP total antes.
**Passos:**

1. `POST /tasks/<T1>/complete` com as 3 corretas.
2. `GET /progress`.
   **Resultado esperado:** `[produto]` 200 `alreadyCompleted:true`, `xpEarned:0`, `bonusXp:0`, `streakCounted:false`. `xp.total` e `history` inalterados (nenhum evento de XP nem dia de estudo novo).

### TRL-12 — Conclusao paralela da mesma tarefa paga XP uma vez

**Pre-condicao:** seed limpo; Ana; tarefa `current` e respostas corretas prontas.
**Passos:**

1. Dispare duas chamadas simultaneas: `curl ... & curl ... & wait` para `POST /tasks/<T>/complete` com as 3 corretas.
2. `GET /progress`.
   **Resultado esperado:** `[produto]` as duas respondem 200; apenas uma tem `alreadyCompleted:false` com `xpEarned` > 0 e a outra `alreadyCompleted:true`, `xpEarned:0`. `history` tem um unico evento da tarefa e `xp.total` subiu so uma vez.

### TRL-13 — Fechar uma etapa paga bonus de 50

**Pre-condicao:** seed limpo; Ana; levar a etapa 3 ate a ultima tarefa (aprovar as tarefas `current` em sequencia).
**Passos:**

1. Aprove a ultima tarefa nao aprovada da etapa 3.
2. `GET /trail`.
   **Resultado esperado:** `[produto]` `bonusXp` inclui 50 (e 100 a mais se o streak fechou 7 nesse dia); `history` mostra item "stage". `/trail` passa para a etapa 4 com `tasksDone: 0` e a primeira tarefa `current`. Figurinha `stage-closed` (ja da Ana).

### TRL-14 — Etapa: detalhe e etapa futura sem bloqueio

**Pre-condicao:** login como Ana.
**Passos:**

1. Abra `/etapas/<id da etapa atual>` e depois a etapa 6 (`deploy-e-observabilidade`) pelo id.
2. `GET $A/stages/<id>`.
   **Resultado esperado:** `[codigo]` 200 com `tasks[]` e status, `xpSoFar` (soma do XP das tarefas feitas), `materials[]`, `certifications[]`, `recommendation` (`mentorName`, `materialTitle`, `quote`, `helpedCount`, `helpedByMe`, `reported`) ou `null`. Etapa futura abre normalmente (sem 409), com todas as tarefas `locked`.

### TRL-15 — Etapa inexistente ou de outra carreira

**Pre-condicao:** Ana.
**Passos:**

1. `GET $A/stages/inexistente`.
2. `GET $A/stages/<id de etapa de cloud>`.
   **Resultado esperado:** `[codigo]` 404 `stage_not_found` nos dois.

### TRL-16 — Marcar recomendacao como "me ajudou"

**Pre-condicao:** etapa com recomendacao (ex.: a que traz mentor); anote `helpedCount` e o `helpedCount` do mentor em `GET /community/mentors`.
**Passos:**

1. `POST $A/stages/<id>/recommendation/helped` com `{"helped":true}`.
2. `GET /stages/<id>` e `GET /community/mentors`.
3. `POST ... helped` com `{"helped":false}`.
   **Resultado esperado:** `[codigo]` passo 2: `helpedCount` +1, `helpedByMe:true`; o `helpedCount` do mentor autor sobe 1. Passo 3: volta ao valor original, `helpedByMe:false`. Corpo sem `helped` booleano: 422.

### TRL-17 — "Me ajudou" em etapa sem recomendacao

**Pre-condicao:** etapa cuja `recommendation` e `null`.
**Passos:**

1. `POST /stages/<id>/recommendation/helped` com `{"helped":true}`.
2. `POST /stages/<id>/recommendation/report`.
   **Resultado esperado:** `[codigo]` 404 nos dois.

### TRL-18 — Reportar recomendacao e idempotente

**Pre-condicao:** etapa com recomendacao.
**Passos:**

1. `POST /stages/<id>/recommendation/report`.
2. Repita.
3. `GET /stages/<id>`.
   **Resultado esperado:** `[codigo]` 200 nas duas chamadas; `recommendation.reported:true`.

### TRL-19 — Conclusao da trilha antes de terminar

**Pre-condicao:** Ana (trilha incompleta).
**Passos:**

1. `GET $A/trail/completion`.
2. Abra `/trilha/concluida` no web.
   **Resultado esperado:** `[codigo]` 409 `trail_not_completed`. No web a tela mostra "Sem conexao" (esperado do produto: 404 ou volta a trilha; ver EXP-21 e Observacoes aceitas).

### TRL-20 — Concluir a trilha inteira

**Pre-condicao:** conta qualquer; aprovar todas as tarefas de todas as etapas (demorado; use a conta `qa.novo@nortly.dev` do ONB-08 ou um mentor, e um script que le o gabarito via `/answers` e envia `/complete`).
**Passos:**

1. Aprove a ultima tarefa da ultima etapa.
2. `GET /trail/completion`.
3. `GET /album`.
   **Resultado esperado:** `[produto]` passo 1: `trailCompleted:true`. Passo 2: 200 `{career, stagesCount, tasksCount}`; a tela `/trilha/concluida` mostra a conclusao. Passo 3: figurinha `trail-complete` desbloqueada.

---

## 4. XP, nivel, streak e timer

### XP-01 — Estado inicial da Ana em /progress

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/progresso`.
2. `GET $A/progress`.
   **Resultado esperado:** `[produto]` 200 com `today` (YYYY-MM-DD de Sao Paulo), `xp{total, level, progressPercent <= 99, toNextLevel}`, `streak{current:6, record:12, countedToday:false}`, `activity` com 42 posicoes (niveis 0 a 3, ultima = hoje com 0), `bonus{xp:100, everyDays:7, received:false, daysToNext:1}`, `timerMinutes:15`, `history` (ate 50, mais recente primeiro). Em `/me/summary`, `streak.atRisk:true`.

### XP-02 — Primeira atividade do dia vira o streak para 7 com bonus de 100

**Pre-condicao:** seed limpo; Ana; ainda nao estudou hoje.
**Passos:**

1. Aprove uma tarefa `current` (ver TRL-08).
2. `GET /progress` e `GET /me/summary`.
   **Resultado esperado:** `[produto]` `streakCounted:true`, `streakDays:7`; `bonusXp` >= 100; `history` mostra "Bonus de 7 dias"; `bonus.received:true`; `streak.current:7`, `record:12` preservado; `atRisk:false`; `activity[41]` >= 1.

### XP-03 — Segunda atividade no mesmo dia nao conta de novo

**Pre-condicao:** XP-02 executado.
**Passos:**

1. Aprove outra tarefa.
2. `POST /timer/complete` com `{"activeSeconds":900}`.
   **Resultado esperado:** `[produto]` `streakCounted:false` nos dois casos; `streak.current` continua 7; sem novo bonus.

### XP-04 — Timer abaixo de 15 min

**Pre-condicao:** Ana.
**Passos:**

1. `POST $A/timer/complete` com `{"activeSeconds":899}`.
   **Resultado esperado:** `[produto]` 422 `timer_incomplete`. No web, o timer nao permite concluir antes de 15 min.

### XP-05 — Timer de 15 min conta o dia (sem XP)

**Pre-condicao:** seed limpo; Ana, sem atividade hoje.
**Passos:**

1. Use `/timer` no web ate 15 min (ou `POST /timer/complete` com `{"activeSeconds":900}`).
2. `GET /progress`.
3. Exploratorio: em outra rodada, recarregue a pagina aos 10 min de timer e observe.
   **Resultado esperado:** `[produto]` o tempo ativo ja contado fica guardado ao recarregar (o produto so conta tempo ativo; 2 min fora do app ou sem conexao nao zera). 200 `{streakCounted:true, streakDays:7, bonusXp:100}`. `history` mostra "Timer de estudo" com xp 0 e o bonus de 7 dias; `xp.total` sobe apenas o bonus (o timer em si nao da XP).
   **Comportamento atual:** recarregar a pagina zera o timer (estado so em memoria): volta a 15:00. Aba oculta ate 2 min retoma; acima disso pausa com o aviso "Pausamos porque voce saiu por mais de 2 minutos...". `[divergencia B]` ou C, a decidir pelo produto (item 10)

### XP-06 — Timer: limites de validacao

**Pre-condicao:** Ana.
**Passos:**

1. `activeSeconds` = -1.
2. `activeSeconds` = 86401.
3. `activeSeconds` = 900.5.
4. `activeSeconds` = "900".
5. Sem corpo.
   **Resultado esperado:** `[codigo]` 422 `invalid_body` nos casos 1 a 4 (inteiro de 0 a 86400); caso 5: 4xx no formato padrao. `activeSeconds` = 86400 e aceito. O servidor confia no valor do cliente (`[divergencia B]` item 11, risco de fraude de streak).

### XP-07 — Streak continua quando o ultimo dia foi ontem e reinicia quando houve falha

**Pre-condicao:** seed limpo; Ana. Para o cenario de falha, no banco apague (ou recue 1 dia) o registro de dia de estudo de "ontem" da Ana (tabela `study_activities`, coluna `day` no formato `YYYY-MM-DD`, filtrando por `user_id`) e recarregue.
**Passos:**

1. Sem o dia de ontem: `GET /progress` e `GET /me/summary`.
2. Conclua uma tarefa hoje.
   **Resultado esperado:** `[produto]` passo 1: `streak.current` mostra 0 (ultimo dia contado anterior a ontem); `record:12` preservado. Passo 2: `streakDays:1` (sequencia nova), sem bonus de 100.

### XP-08 — Niveis: limiares de XP

**Pre-condicao:** conta nova (ONB-08), nivel 1.
**Passos:**

1. Ganhe XP aprovando tarefas e consulte `GET /progress` a cada passo.
2. Anote o XP em que `xp.level` passa de 1 para 2 e de 2 para 3.
   **Resultado esperado:** `[produto]` nivel 2 a partir de 100 XP, nivel 3 a partir de 250, nivel 4 a partir de 450, nivel 5 a partir de 700. `progressPercent` nunca passa de 99; `toNextLevel` = limiar do proximo nivel - XP total. A tarefa que cruza o limiar devolve `newLevel`.

### XP-09 — Bonus de 7 dias se repete a cada multiplo de 7

**Pre-condicao:** manipular o historico: no banco, insira dias de estudo de 6 dias consecutivos terminando ontem para uma conta nova (ou use o streak 13 da Ana editando os dias) e conclua uma atividade hoje.
**Passos:**

1. Aprove uma tarefa quando o streak ia de 13 para 14.
   **Resultado esperado:** `[produto]` `streakDays:14` e `bonusXp` inclui 100 de novo; `history` traz outro "Bonus de 7 dias". Em outros dias (streak 8, 9...) nao ha bonus.

### XP-10 — Mapa de atividade (42 dias)

**Pre-condicao:** Ana, depois de duas atividades hoje (tarefa e tarefa).
**Passos:**

1. `GET /progress` e olhe `activity[41]`.
2. Compare com os dias do seed.
   **Resultado esperado:** `[design]` 42 posicoes; a ultima e hoje; o valor e 0 sem atividade, 1, 2 e 3 para 3 ou mais atividades no dia. Na tela `/progresso` a intensidade da cor acompanha.

---

## 5. Ranking

### RNK-01 — Ranking da semana atual

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/ranking`.
2. `GET $A/ranking/weekly`.
   **Resultado esperado:** `[produto]` 200 com `top` de ate 20 ordenado por XP da semana (desc), `me{position, nickname, xp, isMe:true}`, `target{position, xpNeeded}` (quem esta logo acima; `xpNeeded` = diferenca + 1; `null` se for 1o), `resetsAt`, `resetsInDays` >= 1 e `nextTaskXp`.

### RNK-02 — Semana passada

**Pre-condicao:** Ana.
**Passos:**

1. No web alterne para "semana passada".
2. `GET $A/ranking/weekly?week=last`.
   **Resultado esperado:** `[produto]` 200 com os 20 concorrentes com XP da semana anterior (segunda a domingo, horario de Sao Paulo); a Ana aparece em `me` mesmo com 0 XP.

### RNK-03 — Parametro de semana invalido

**Pre-condicao:** Ana.
**Passos:**

1. `GET $A/ranking/weekly?week=next`.
   **Resultado esperado:** `[codigo]` 422 `invalid_query`.

### RNK-04 — Ganhar XP sobe no ranking

**Pre-condicao:** seed limpo; Ana; anote `me.position`, `me.xp` e `target.xpNeeded`.
**Passos:**

1. Aprove uma tarefa (ver XP-02; o bonus de 100 conta).
2. `GET /ranking/weekly`.
   **Resultado esperado:** `[produto]` `me.xp` subiu exatamente pelo XP total ganho (tarefa + bonus); `me.position` menor ou igual a anterior; `target` aponta para o novo rival acima.

### RNK-05 — Primeiro colocado nao tem alvo

**Pre-condicao:** conta com o maior XP da semana (use `grantXp` equivalente: aprove tarefas com a conta ate passar do 1o, ou pegue o 1o colocado do seed e logue com ele).
**Passos:**

1. `GET /ranking/weekly` com essa conta.
   **Resultado esperado:** `[produto]` `me.position:1` e `target:null`.

### RNK-06 — Desempate estavel

**Pre-condicao:** duas contas com o mesmo XP na semana (por exemplo, duas contas novas com 0 XP).
**Passos:**

1. Consulte `GET /ranking/weekly` varias vezes, de contas diferentes.
   **Resultado esperado:** `[codigo]` a ordem entre empatados e sempre a mesma (XP desc e depois id), sem trocar entre chamadas.

### RNK-07 — Privacidade do ranking

**Pre-condicao:** seed limpo; Ana e Bia (abas separadas). Ana aparece no top 20 de Bia (ou Bia na da Ana).
**Passos:**

1. Ana: `PATCH /profile/privacy` com `{"showRanking":false}`.
2. Bia: `GET /ranking/weekly`.
3. Ana: `GET /ranking/weekly`.
   **Resultado esperado:** `[produto]` passo 2: Ana nao aparece em `top` e nao entra na contagem de posicoes de Bia. Passo 3: Ana continua se vendo em `me`. Ao religar `showRanking`, a Ana volta ao ranking da Bia.

### RNK-08 — Bloqueio nao afeta o ranking

**Pre-condicao:** Ana e Bia; Bia no top 20 da Ana.
**Passos:**

1. Ana bloqueia Bia (`POST /community/blocks`).
2. Ana: `GET /ranking/weekly`.
   **Resultado esperado:** `[codigo]` Bia continua aparecendo no ranking da Ana (o produto nao define se o bloqueado some do ranking; observacao, item 18. O bloqueio so afeta comunidade, salas, mentores, pessoas e notificacoes).

---

## 6. Album

### ALB-01 — Album da Ana

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/album`.
2. `GET $A/album`.
   **Resultado esperado:** `[design]` a tela mostra "x de 13" e o grupo Habito tem 4 figurinhas (confirmar com o produto se `welcome` e intencional).
   **Comportamento atual:** a API devolve 13 figurinhas, as 12 do design (Habito: Primeiro dia, Semana de fogo, Mes inteiro; Estudo; Comunidade; Ferramentas de IA) mais `welcome` no grupo Habito. O design antigo mostra "5 de 12". `[divergencia A]` (item 14). Desbloqueadas: `welcome`, `first-day`, `fire-week`, `first-task`, `first-try`, `stage-closed`, `in-group`, `first-post`, `with-mentor` (se alguma tarefa feita tem mentor) e `resume`. Bloqueadas: `full-month`, `interview`, `trail-complete`.

### ALB-02 — Marcar figurinha como vista

**Pre-condicao:** figurinha desbloqueada com `isNew:true`.
**Passos:**

1. `POST $A/album/stickers/welcome/seen` (ou o id com `isNew:true`).
2. `GET /album`.
   **Resultado esperado:** `[codigo]` `isNew:false` para esse id depois da chamada.

### ALB-03 — Seen em figurinha inexistente e bloqueada

**Pre-condicao:** Ana.
**Passos:**

1. `POST /album/stickers/xyz/seen`.
2. `POST /album/stickers/interview/seen` (bloqueada).
3. `GET /album`.
   **Resultado esperado:** `[codigo]` passo 1: 404 `sticker_not_found`. Passo 2: 200 sem efeito; `interview` segue `unlocked:false`.

### ALB-04 — Compartilhar figurinha na comunidade

**Pre-condicao:** Ana; figurinha desbloqueada.
**Passos:**

1. `POST /album/stickers/fire-week/share` com `{"text":"7 dias seguidos!"}`.
2. Abra `/comunidade`.
   **Resultado esperado:** `[codigo]` 201 `{postId}`. O post aparece no topo do feed com `tag:'conquista'` e `sticker:'fire-week'`.

### ALB-05 — Compartilhar: bloqueada e texto invalido

**Pre-condicao:** Ana.
**Passos:**

1. `POST /album/stickers/interview/share` com texto valido.
2. `POST /album/stickers/welcome/share` com `{"text":""}`.
3. Idem com texto de 1001 caracteres.
   **Resultado esperado:** `[codigo]` passo 1: 409 `sticker_locked`. Passos 2 e 3: 422 `invalid_post`.

### ALB-06 — `first-post` ao publicar o primeiro post

**Pre-condicao:** conta nova (ONB-08), sem posts.
**Passos:**

1. `GET /album` e confirme `first-post` bloqueada.
2. Publique um post (COM-02).
3. `GET /album`.
   **Resultado esperado:** `[design]` `first-post` passa a `unlocked:true` com `isNew:true`.

### ALB-07 — `in-group` ao entrar em qualquer sala

**Pre-condicao:** conta nova; Sala Cloud ao vivo.
**Passos:**

1. Entre na Sala Cloud (SAL-04).
2. `GET /album`.
   **Resultado esperado:** `[design]` `in-group` desbloqueada. Continua desbloqueada depois de sair da sala.

### ALB-08 — `first-task`, `first-try` e `with-mentor`

**Pre-condicao:** conta nova.
**Passos:**

1. Aprove a primeira tarefa com 3/3.
2. `GET /album`.
   **Resultado esperado:** `[design]` `first-task` e `first-try` desbloqueadas; `with-mentor` desbloqueada se a tarefa aprovada tem mentor (veja `mentorName` em `GET /tasks/:id`). Com 2/3 nao se desbloqueia `first-try`.

### ALB-09 — `first-day`, `fire-week` e `full-month` pelo recorde

**Pre-condicao:** conta nova.
**Passos:**

1. Conclua a primeira atividade do dia e consulte o album (`first-day`).
2. Para `fire-week` e `full-month`, no banco insira dias de estudo consecutivos formando recorde >= 7 e depois >= 30 e consulte o album.
   **Resultado esperado:** `[design]` `first-day` com 1 dia; `fire-week` com recorde >= 7; `full-month` com recorde >= 30.

### ALB-10 — Figurinha `interview`

**Pre-condicao:** Ana.
**Passos:**

1. Conclua uma entrevista (IA-13).
2. `GET /album`.
   **Resultado esperado:** `[design]` `interview` desbloqueada.

### ALB-11 — Figurinha `resume` sobrevive a limpeza de resultados

**Pre-condicao:** Ana (a figurinha `resume` ja existe).
**Passos:**

1. `DELETE $A/account/saved-results/resume`.
2. `GET /album` e `GET /ai/resume/analyses/latest`.
   **Resultado esperado:** `[codigo]` `latest` devolve `{analysis:null}` mas `resume` continua desbloqueada (o fato de consumo permanece).

### ALB-12 — `stage-closed` ao fechar etapa

**Pre-condicao:** conta nova, 1a etapa a um passo de fechar.
**Passos:**

1. Aprove a ultima tarefa da etapa 1.
2. `GET /album`.
   **Resultado esperado:** `[design]` `stage-closed` desbloqueada junto com o bonus de 50.

---

## 7. Comunidade (posts, respostas, curtidas)

### COM-01 — Feed da comunidade

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/comunidade`.
2. `GET $A/community/posts`.
   **Resultado esperado:** `[codigo]` 200 com ate 50 posts, mais recentes primeiro; cada post tem `author{id, name, isMentor, isMe, careerId, avatarUrl}`; o post proprio da Ana aparece com `isMe:true` e a resposta da Carla conta em `replyCount`.

### COM-02 — Publicar post

**Pre-condicao:** Ana.
**Passos:**

1. No web, publique "Primeiro teste QA" com a tag `duvida`.
2. Pela API: `POST $A/community/posts` com `{"text":"Teste QA","tag":"back-end"}`.
   **Resultado esperado:** `[codigo]` 201 com o post criado (autor Ana, `isMe:true`); aparece no topo do feed.

### COM-03 — Texto do post invalido

**Pre-condicao:** Ana.
**Passos:**

1. `POST /community/posts` com `{"text":"   ","tag":"duvida"}`.
2. Com texto de 1001 caracteres.
3. Com texto de exatamente 1000 caracteres.
   **Resultado esperado:** `[produto]` passos 1 e 2: 422 `invalid_post`. Passo 3: 201 (o texto e aparado antes de validar).

### COM-04 — Tags aceitas e recusadas

**Pre-condicao:** Ana.
**Passos:**

1. Poste com cada tag: `back-end`, `cloud`, `dados`, `duvida`, `conquista`.
2. Poste com `front-end` e com `qualquer`.
   **Resultado esperado:** `[codigo]` passo 1: 201 em todas. Passo 2: 422 `invalid_post` (so carreiras publicadas, `duvida` e `conquista`).

### COM-05 — Detalhe do post com respostas

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra o post da Ana com a resposta da Carla (`/comunidade/:postId`).
2. `GET $A/community/posts/<id>`.
   **Resultado esperado:** `[codigo]` 200 `{visibility:'visible', post, replies}` com a resposta da Carla (autor mentora, `isMentor:true`).

### COM-06 — Post inexistente

**Pre-condicao:** Ana.
**Passos:**

1. `GET /community/posts/inexistente`.
2. `POST /community/posts/inexistente/like`.
3. `POST /community/posts/inexistente/replies` com texto valido.
   **Resultado esperado:** `[codigo]` 404 `post_not_found` nos tres casos.

### COM-07 — Curtir e descurtir post (toggle)

**Pre-condicao:** Ana; qualquer post de outra pessoa; anote `likes`.
**Passos:**

1. `POST /community/posts/<id>/like`.
2. Repita.
   **Resultado esperado:** `[codigo]` primeira chamada `{liked:true, likes:N+1}`; segunda `{liked:false, likes:N}`. A tela atualiza o coracao e o contador.

### COM-08 — Responder post

**Pre-condicao:** Bia e Ana (abas separadas).
**Passos:**

1. Bia responde o post da Ana: `POST /community/posts/<id>/replies` com `{"text":"Boa pergunta!"}`.
2. Abra o post de qualquer conta.
   **Resultado esperado:** `[codigo]` 201 com a resposta; aparece em `replies` e `replyCount` sobe 1. A Ana recebe notificacao (ver NOT-03).

### COM-09 — Resposta invalida

**Pre-condicao:** Ana.
**Passos:**

1. `POST /community/posts/<id>/replies` com `{"text":""}`.
2. Com 1001 caracteres.
   **Resultado esperado:** `[codigo]` 422 `invalid_reply`.

### COM-10 — Curtir resposta (toggle)

**Pre-condicao:** post com resposta da Carla.
**Passos:**

1. Ana: `POST /community/posts/<id>/replies/<replyId>/like`.
2. Repita.
   **Resultado esperado:** `[codigo]` `{liked:true, likes:N+1}` e depois `{liked:false, likes:N}`.

### COM-11 — Curtir resposta inexistente

**Pre-condicao:** Ana.
**Passos:**

1. `POST /community/posts/<id>/replies/inexistente/like`.
   **Resultado esperado:** `[codigo]` 404 `reply_not_found`.

### COM-12 — Autor aparece conforme a privacidade

**Pre-condicao:** Ana e Bia.
**Passos:**

1. Ana: `PATCH /profile/privacy` com `{"showCareer":false,"showAvatar":false}`.
2. Bia: `GET /community/posts` e olhe o autor do post da Ana.
3. Ana: o mesmo `GET`.
   **Resultado esperado:** `[produto]` para a Bia, `author.careerId:null` e `author.avatarUrl:null`; para a Ana (autora), os dados completos.

### COM-13 — Feed oculta posts denunciados e de bloqueados

**Pre-condicao:** Ana e Bia, cada uma com pelo menos um post.
**Passos:**

1. Ana denuncia um post da Bia (MOD-01) e bloqueia o Caio (MOD-05).
2. Ana: `GET /community/posts`.
3. Bia: `GET /community/posts`.
   **Resultado esperado:** `[codigo]` para a Ana, o post denunciado e os posts do Caio nao aparecem. Para a Bia, o feed segue completo (a denuncia so some para quem denunciou).

### COM-14 — Post de conta excluida

**Pre-condicao:** Bia e conta descartavel `qa.novo@nortly.dev` (ONB-08) que postou e foi respondida pela Bia.
**Passos:**

1. A conta descartavel executa `DELETE /account` (CTA-02).
2. Bia: `GET /community/posts` e `GET /community/posts/<id>`.
   **Resultado esperado:** `[codigo]` o post some do feed. O detalhe responde 200 `{visibility:'removed', replies}` (as respostas de terceiros ficam ate o expurgo).

### COM-15 — Post oculto responde 200 hidden

**Pre-condicao:** Ana e Bia; Ana bloqueou a Bia (ou denunciou o post da Bia).
**Passos:**

1. Ana: `GET /community/posts/<id do post da Bia>`.
2. Ana: tente curtir e responder esse post.
   **Resultado esperado:** `[codigo]` passo 1: 200 `{visibility:'hidden'}` (nao 404). Passo 2: 404 `post_not_found`.

---

## 8. Denuncia e bloqueio

### MOD-01 — Denunciar post

**Pre-condicao:** Ana e Bia; post da Bia.
**Passos:**

1. Ana: `POST $A/community/reports` com `{"targetType":"post","targetId":"<id>","reason":"spam"}`.
2. Ana: `GET /community/posts`.
3. Bia: `GET /community/posts`.
   **Resultado esperado:** `[produto]` 201 `{ok:true}`; o post some do feed da Ana e continua para a Bia.

### MOD-02 — Denunciar resposta

**Pre-condicao:** post com resposta de terceiro.
**Passos:**

1. Ana denuncia a resposta (`targetType:"reply"`, `reason:"offensive"`).
2. Ana: `GET /community/posts/<id>`.
   **Resultado esperado:** `[codigo]` 201; a resposta some da lista da Ana e nao conta em `replyCount` dela; curtir essa resposta da 404 `reply_not_found`.

### MOD-03 — Denunciar sala e membro

**Pre-condicao:** Ana; Sala Dados visivel.
**Passos:**

1. Ana denuncia a sala (`targetType:"room"`).
2. Ana: `GET /community/rooms`.
3. Ana denuncia um membro (`targetType:"member"`, `targetId` = id da Bia).
4. Ana: veja o feed e as listas.
   **Resultado esperado:** `[codigo]` passo 1: 201; passo 2: a sala some da lista da Ana (e `GET /community/rooms/<id>` responde 404 `room_not_found`). Passo 3: 201 mas nada some (denuncia de `member` so registra).

### MOD-04 — Denuncia: validacao e alvo inexistente

**Pre-condicao:** Ana.
**Passos:**

1. `POST /community/reports` com `targetType:"post"` e `targetId:"inexistente"`.
2. Com `reason:"xyz"`.
3. Com `targetType:"comment"`.
4. Repita uma denuncia valida duas vezes.
   **Resultado esperado:** `[codigo]` passo 1: 404 `target_not_found`. Passos 2 e 3: 422 `invalid_body`. Passo 4: 201 `{ok:true}` nas duas vezes (idempotente, sem duplicar efeito).

### MOD-05 — Bloquear usuario

**Pre-condicao:** Ana e Bia.
**Passos:**

1. Ana: `POST $A/community/blocks` com `{"userId":"<id da Bia>"}`.
2. Ana: `GET /account`.
   **Resultado esperado:** `[codigo]` 201 `{ok:true}`; `blocked[]` inclui a Bia. Repetir o bloqueio tambem da 201.

### MOD-06 — Bloqueio invalido

**Pre-condicao:** Ana.
**Passos:**

1. Bloquear o proprio id.
2. Bloquear id inexistente.
   **Resultado esperado:** `[codigo]` passo 1: 422 `invalid_block`. Passo 2: 404 `person_not_found`.

### MOD-07 — Efeitos do bloqueio na comunidade

**Pre-condicao:** Ana bloqueia Bia (MOD-05); Bia tem post e uma resposta num post de terceiro; Bia criou uma sala (SAL-13).
**Passos:**

1. Ana: `GET /community/posts`, abra o post em que a Bia respondeu, `GET /community/rooms`, `GET /community/mentors`.
2. Ana: `GET /community/people/<id da Bia>`.
   **Resultado esperado:** `[codigo]` posts da Bia ausentes; respostas da Bia ausentes e fora do `replyCount`; a sala da Bia ausente (e participantes/interessados bloqueados omitidos nas salas dos outros); passo 2: 404 `person_not_found`.

### MOD-08 — Bloqueio de mentor

**Pre-condicao:** Ana.
**Passos:**

1. Ana bloqueia a Carla.
2. `GET /community/mentors` e `GET /community/people/<id da Carla>`.
   **Resultado esperado:** `[codigo]` a Carla some da lista de mentores e a pessoa responde 404 `person_not_found`. A resposta dela no post da Ana tambem some para a Ana.

### MOD-09 — Bloqueio e mao unica

**Pre-condicao:** Ana bloqueou a Bia.
**Passos:**

1. Bia: `GET /community/posts` e `GET /community/people/<id da Ana>`.
   **Resultado esperado:** `[codigo]` Bia continua vendo os posts da Ana normalmente (o bloqueio so afeta quem bloqueou).

### MOD-10 — Bloqueado nao notifica o bloqueador

**Pre-condicao:** Ana bloqueou a Bia; terminal da API visivel.
**Passos:**

1. Bia responde um post da Ana (os dois visiveis para a Bia).
2. Ana: `GET /notifications`.
   **Resultado esperado:** `[codigo]` 201 para a Bia; nenhuma notificacao nova para a Ana e nada no log do push.

### MOD-11 — Notificacoes do bloqueado somem do centro

**Pre-condicao:** Bia respondeu um post da Ana (a Ana tem notificacao "Bia respondeu sua conversa"); anote `unreadNotifications`.
**Passos:**

1. Ana bloqueia a Bia.
2. `GET /notifications` e `GET /me/summary`.
   **Resultado esperado:** `[codigo]` a notificacao da Bia some da lista e `unreadNotifications` diminui.

### MOD-12 — Desbloquear

**Pre-condicao:** Ana bloqueou a Bia.
**Passos:**

1. Ana: `DELETE $A/account/blocks/<id da Bia>`.
2. Repita o mesmo `DELETE`.
3. `GET /community/posts`.
   **Resultado esperado:** `[codigo]` passo 1: 200; passo 3: posts da Bia de volta. Passo 2: 404 (nao bloqueado). Notificacao da Bia volta ao centro.

### MOD-13 — Lembrete de sala nao dispara para criador bloqueado

**Pre-condicao:** Ana pediu lembrete da "Sala Back-end" (Rafael) e bloqueou o Rafael; Sala Back-end comecando em menos de 15 min (ajuste o horario no banco).
**Passos:**

1. Aguarde o tick do job de sala comecando.
   **Resultado esperado:** `[codigo]` nenhuma notificacao de sala para a Ana; log sem push para ela.

---

## 9. Mentores e pessoas

### MEN-01 — Lista de mentores

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra a area de mentores na comunidade.
2. `GET $A/community/mentors`.
   **Resultado esperado:** `[codigo]` 200 com Carla, Rafael, Julia e Diego (apenas verificados). Campos: `title`, `careerId`, `avatarUrl`, `bio`, `level`, `streakDays`, `links[]` (Carla com linkedin e github), `helpedCount`, `trailsPublished` (Carla 1, Rafael 0), `answers`, `recommendations[]`.

### MEN-02 — Perfil publico de mentor

**Pre-condicao:** Ana.
**Passos:**

1. Abra `/pessoas/<id da Carla>`.
2. `GET $A/community/people/<id da Carla>`.
   **Resultado esperado:** `[codigo]` 200 `{visibility:'public', mentor}` com os dados do MEN-01.

### MEN-03 — Mentor com avatar desligado vira `private`, mas segue listado

**Pre-condicao:** Carla e Ana.
**Passos:**

1. Carla: `PATCH /profile/privacy` com `{"showAvatar":false}`.
2. Ana: `GET /community/people/<id da Carla>`.
3. Ana: `GET /community/mentors`.
   **Resultado esperado:** `[codigo]` passo 2: 200 `{visibility:'private', id, name}`. Passo 3: a Carla continua listada (com `avatarUrl:null`).

### MEN-04 — Pessoa comum e sempre `private`

**Pre-condicao:** Ana.
**Passos:**

1. `GET /community/people/<id da Bia>` (Bia com todas as flags de privacidade ligadas) e abra `/pessoas/<id da Bia>`.
2. Bia desliga um item (ex.: `showCareer`) e repita.
   **Resultado esperado:** `[produto]` perfil publico com carreira, nivel, streak e conquistas; com um item desligado, esconde so aquele item.
   **Comportamento atual:** 200 `{visibility:'private', id, name}`: so o primeiro nome, para qualquer pessoa sem selo de mentor, ignorando as flags ligadas (`GetPersonUseCase`). `[divergencia C]` (item 2): abrir bug.

### MEN-05 — Pessoa inexistente

**Pre-condicao:** Ana.
**Passos:**

1. `GET /community/people/inexistente`.
   **Resultado esperado:** `[codigo]` 404 `person_not_found`.

### MEN-06 — Privacidade do mentor refletida para os outros

**Pre-condicao:** Carla e Ana (abas separadas).
**Passos:**

1. Carla desliga `showJobTitle`, `showCareer`, `showLevelStreak`, `showLinkedin` e `showGithub` (um por vez, conferindo `GET /community/mentors` da Ana a cada passo).
   **Resultado esperado:** `[produto]` `title:''`, `careerId:null`, `level` e `streakDays` null, e os links de linkedin e github saindo de `links[]`, nessa correspondencia. Carla, vendo a si mesma, enxerga tudo.

### MEN-07 — Contagens do mentor

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Anote `helpedCount` e `answers` da Carla.
2. Marque "me ajudou" numa recomendacao da Carla (TRL-16).
3. Peca a Carla que responda outro post (ou responda como Carla).
4. `GET /community/mentors`.
   **Resultado esperado:** `[codigo]` `helpedCount` +1 e `answers` +1.

### MEN-08 — Trilhas publicadas contam so as aprovadas

**Pre-condicao:** Rafael com trilha em revisao (`trailsPublished:0`).
**Passos:**

1. Admin aprova a trilha do Rafael (`approved`, ver MTR-16).
2. `GET /community/mentors`.
   **Resultado esperado:** `[codigo]` `trailsPublished` do Rafael passa a 1.

---

## 10. Salas de estudo

### SAL-01 — Lista de salas do seed

**Pre-condicao:** seed recente (menos de 80 min); Ana.
**Passos:**

1. Abra a lista de salas na comunidade.
2. `GET $A/community/rooms`.
   **Resultado esperado:** `[codigo]` 200 com "Sala Cloud" (`live`, `studyingCount` 4), "Sala Dados" (`full`, 8 dentro) e "Sala Back-end" (`scheduled`, `interestedCount` 2), nesta ordem (ao vivo primeiro, depois por horario). Campos: `time` ("19h30"), `day`, `slot`, `reminded`, `joined`, `capacity:8`.

### SAL-02 — Detalhe da sala

**Pre-condicao:** Ana; Sala Cloud ao vivo.
**Passos:**

1. Abra `/salas/<id da Sala Cloud>`.
2. `GET $A/community/rooms/<id>`.
   **Resultado esperado:** `[codigo]` 200 com `creatorName` (Julia), `isCreator:false`, `participants[]` (com `minutes` desde que entrou, `isMentor`, `isMe`), `interested[]`, `focusEndsAt`, `streakMinutes:15`, `session:null`. O foco de 25 ou 50 min e seguido de pausa de 5 min (ver SAL-13).

### SAL-03 — Sala inexistente ou encerrada

**Pre-condicao:** Ana.
**Passos:**

1. `GET /community/rooms/inexistente`.
2. No banco, recue o inicio da Sala Cloud para mais de 120 min atras (tabela `rooms`, coluna `starts_at`) e repita o `GET` e a listagem.
   **Resultado esperado:** `[codigo]` 404 `room_not_found` nos dois; a sala encerrada some da lista.

### SAL-04 — Entrar em sala ao vivo

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Na Sala Cloud, toque em "Entrar".
2. `POST $A/community/rooms/<id>/join`.
   **Resultado esperado:** `[codigo]` 200 com o detalhe; `session.joinedAt` preenchido, `session.streakCounted:false`, Ana em `participants` com `isMe:true`, `studyingCount` 5. O resumo da Home (`studyRoom`) passa a mostrar essa sala.

### SAL-05 — Entrar de novo na mesma sala mantem `joinedAt`

**Pre-condicao:** SAL-04.
**Passos:**

1. Anote `session.joinedAt`.
2. Repita o `join` apos 1 minuto.
   **Resultado esperado:** `[codigo]` 200 e o mesmo `joinedAt`.

### SAL-06 — Sair e entrar zera `joinedAt`

**Pre-condicao:** SAL-04.
**Passos:**

1. `POST /community/rooms/<id>/leave`.
2. `POST /community/rooms/<id>/join` de novo.
   **Resultado esperado:** `[codigo]` `leave` 200 `{ok:true}`; novo `joinedAt` posterior ao primeiro; contagem de minutos recomecada.

### SAL-07 — Sair de sala em que nao esta

**Pre-condicao:** Ana fora de qualquer sala.
**Passos:**

1. `POST /community/rooms/<id>/leave`.
   **Resultado esperado:** `[codigo]` 200 `{ok:true}`.

### SAL-08 — Entrar em outra sala tira da anterior

**Pre-condicao:** Ana na Sala Cloud; Sala Back-end ainda agendada (ajuste o inicio no banco para o passado se precisar de outra sala ao vivo, ou crie uma ao vivo, SAL-13).
**Passos:**

1. Entre na segunda sala ao vivo.
2. `GET` do detalhe da Sala Cloud.
   **Resultado esperado:** `[codigo]` Ana sai da Sala Cloud automaticamente (uma presenca por usuario) e a contagem da primeira cai 1.

### SAL-09 — Sala cheia

**Pre-condicao:** seed limpo; Ana fora da Sala Dados.
**Passos:**

1. `POST /community/rooms/<id da Sala Dados>/join`.
   **Resultado esperado:** `[produto]` 409 `room_full`. Na lista a sala aparece `full`. Se a Ana estivesse dentro, o status seria `live`.

### SAL-10 — Concorrencia: 9 entradas para sala de 8

**Pre-condicao:** sala ao vivo vazia criada pela Ana (SAL-13 com horario imediato) e 9 contas logadas (use Bia, Caio, Duda, Enzo, Fe, Gui, Helo, Igor, Juju com jars).
**Passos:**

1. Dispare 9 `POST /community/rooms/<id>/join` simultaneos (um por jar, em background e `wait`).
2. `GET /community/rooms/<id>`.
   **Resultado esperado:** `[produto]` exatamente 8 respostas 200 e 1 resposta 409 `room_full`; `participants` tem 8 itens.

### SAL-11 — Entrar em sala agendada

**Pre-condicao:** seed limpo; Sala Back-end agendada.
**Passos:**

1. `POST /community/rooms/<id da Sala Back-end>/join`.
   **Resultado esperado:** `[codigo]` 409 `room_not_started`.

### SAL-12 — Lembrete (toggle)

**Pre-condicao:** Ana; Sala Back-end agendada.
**Passos:**

1. `POST /community/rooms/<id>/remind`.
2. Repita.
   **Resultado esperado:** `[codigo]` `{reminded:true}` e `interestedCount` 3; depois `{reminded:false}` e `interestedCount` 2.

### SAL-13 — Criar sala

**Pre-condicao:** Ana.
**Passos:**

1. No web, crie "Sala QA" com carreira `back-end`, dia "hoje", horario daqui a 30 min e foco 25.
2. Pela API: `POST $A/community/rooms` com `{"name":"Sala QA","careerId":"back-end","day":"today","time":"HH:MM","focusMinutes":25}`.
   **Resultado esperado:** `[produto]` 201 com o resumo da sala (`scheduled`); `isCreator:true` no detalhe e `reminded:true` (criador fica com lembrete ligado). Aparece na lista. O foco e de 25 ou 50 min com pausa de 5 min depois.
   **Comportamento atual:** `focusMinutes` aceita so 25 ou 50 (`z.union([25, 50])`); nao ha pausa nem ciclo seguinte e, ao fim do foco, a sala fica "encerrada" na UI (`completed`). `[divergencia B]` (item 12)

### SAL-14 — Criar sala: validacoes

**Pre-condicao:** Ana.
**Passos:**

1. `name` com 2 e com 61 caracteres.
2. `careerId` `front-end` e `inexistente`.
3. `day` `yesterday`; `time` `9:5`; `focusMinutes` 30.
4. Sala de hoje com horario mais de 120 min no passado.
   **Resultado esperado:** `[produto]` 422 `invalid_room` em todos.

### SAL-15 — Sala criada com horario ate 120 min no passado nasce ao vivo

**Pre-condicao:** Ana; hora atual conhecida.
**Passos:**

1. Crie sala "hoje" com horario 30 min atras.
   **Resultado esperado:** `[codigo]` 201 com `status:'live'`; permite `join` imediato.

### SAL-16 — Cancelar sala

**Pre-condicao:** Ana criou uma sala ao vivo (SAL-15) e a Bia entrou nela.
**Passos:**

1. Ana: `POST /community/rooms/<id>/cancel`.
2. Ana: `GET /community/rooms/<id>` e a listagem.
3. Bia: `POST .../join` e `POST .../remind`.
4. Ana: repita o `cancel`.
   **Resultado esperado:** `[codigo]` passo 1: 200 `{ok:true}`, todos saem da sala. Passo 2: detalhe com `status:'cancelled'`; some da lista. Passo 3: 410 `room_cancelled` nas duas. Passo 4: 200 (idempotente).

### SAL-17 — Cancelar sala sem ser criador

**Pre-condicao:** Ana; Sala Cloud (Julia).
**Passos:**

1. `POST /community/rooms/<id da Sala Cloud>/cancel`.
   **Resultado esperado:** `[codigo]` 403 `not_creator`.

### SAL-18 — Registrar minutos sem estar na sala

**Pre-condicao:** Ana fora da sala.
**Passos:**

1. `POST /community/rooms/<id>/study-minutes`.
   **Resultado esperado:** `[codigo]` 409 `not_in_room`.

### SAL-19 — Menos de 15 minutos nao conta

**Pre-condicao:** Ana entra na Sala Cloud agora.
**Passos:**

1. Imediatamente: `POST /community/rooms/<id>/study-minutes`.
   **Resultado esperado:** `[produto]` 200 `{streakCounted:false}`; `session.streakCounted:false`. Os minutos sao calculados pelo servidor (o cliente nao envia nada).

### SAL-20 — 15 minutos contam o dia, uma vez por presenca

**Pre-condicao:** seed limpo; Ana; sem atividade hoje; entrou na sala ha mais de 15 min (espere ou, no banco, recue o horario de entrada da presenca para 16 minutos atras).
**Passos:**

1. `POST /community/rooms/<id>/study-minutes`.
2. Repita.
3. `GET /progress`.
   **Resultado esperado:** `[produto]` passo 1: `{streakCounted:true, streakDays:7}`, `session.streakCounted:true`. Passo 2: `streakCounted:true` sem gravar de novo. Passo 3: `streak.current:7`, `countedToday:true`, um unico dia de estudo hoje.

### SAL-21 — Sala + tarefa no mesmo dia nao duplica o dia

**Pre-condicao:** Ana ja aprovou tarefa hoje; presenca de 16 min.
**Passos:**

1. `POST /community/rooms/<id>/study-minutes`.
2. `GET /progress`.
   **Resultado esperado:** `[produto]` `streak.current` nao muda (nao soma 2 dias); nenhum bonus novo.

### SAL-22 — Minutos limitados ao fim da sala

**Pre-condicao:** Ana entrou na Sala Cloud (`session.streakCounted:false`); no banco, em `rooms`, ponha `starts_at` da sala 200 min atras (a sala terminou 80 min atras) e, em `room_presences`, ponha `joined_at` da Ana 10 min antes do fim da sala (190 min atras).
**Passos:**

1. `POST /community/rooms/<id>/study-minutes`.
2. Ajuste `joined_at` para 20 min antes do fim da sala (200 min atras + 100 min) e repita.
   **Resultado esperado:** `[codigo]` passo 1: `streakCounted:false`, mesmo com 190 min de relogio, porque o tempo considerado e `min(agora, fim da sala) - joinedAt` = 10 min. Passo 2: `streakCounted:true` (20 min contados).

### SAL-23 — Sala denunciada ou de bloqueado

**Pre-condicao:** Ana.
**Passos:**

1. Ana denuncia a Sala Cloud (MOD-03) e bloqueia o Diego (criador da Sala Dados).
2. `GET /community/rooms` e `GET /community/rooms/<id>` das duas.
   **Resultado esperado:** `[codigo]` as duas somem da lista da Ana e o detalhe responde 404 `room_not_found`. Outras contas continuam vendo.

### SAL-24 — Participantes bloqueados omitidos

**Pre-condicao:** Ana bloqueou a Bia; Bia esta na Sala Cloud.
**Passos:**

1. Ana: `GET /community/rooms/<id>`.
   **Resultado esperado:** `[codigo]` a Bia nao aparece em `participants` nem `interested` para a Ana.

### SAL-25 — Sugestao de sala na Home

**Pre-condicao:** seed limpo; Ana fora de salas.
**Passos:**

1. `GET /me/summary`.
2. Entre numa sala e repita.
   **Resultado esperado:** `[codigo]` passo 1: `studyRoom` = melhor sala com vaga (preferindo a carreira da Ana, mais cheia, mais cedo; a cheia fica de fora). Passo 2: `studyRoom` = a sala em que ela esta. Sem nenhuma sala disponivel: `null`.

---

## 11. Mentoria (selo e trilha de mentor)

Desde o Marco 1 do Admin, `/admin/*` exige a sessao da equipe (`nortly_admin_session`): `admin.jar` recebe 401 e os casos abaixo que decidem com ele valem com a Fundadora ou o Revisor da secao 25. A decisao de candidatura usa o corpo novo (`decision`, `checklist`, `reason`, `version`) e `Idempotency-Key`.

### MTR-01 — Estado inicial por conta

**Pre-condicao:** seed limpo.
**Passos:**

1. `GET $A/mentorship` como Ana, Carla e Rafael.
   **Resultado esperado:** `[produto]` Ana `status:'none'`; Carla e Rafael `status:'verified'`. Resposta traz `linkedinUrl`, `jobTitle`, `submittedAt`, `retryAvailableAt`, `reviewBusinessDays:5` e `retryDays:7`.

### MTR-02 — Conectar LinkedIn pela mentoria

**Pre-condicao:** conta sem LinkedIn (Ana).
**Passos:**

1. `POST $A/mentorship/linkedin`.
2. Repita.
3. `GET /profile`.
   **Resultado esperado:** `[codigo]` `linkedin.com/in/ana` conectado e `showLinkedin` ligado; a segunda chamada mantem o mesmo link; `connections.linkedin` preenchido.

### MTR-03 — Pedir o selo

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Em `/perfil/mentoria`, preencha LinkedIn `https://linkedin.com/in/ana-qa`, cargo "Engenheira de Software", motivo com 10+ caracteres e marque o consentimento.
2. Pela API: `POST $A/mentorship/application` com `{"linkedinUrl":"...","jobTitle":"...","reason":"...","consent":true}`.
3. `GET /mentorship`.
   **Resultado esperado:** `[codigo]` 201 com `status:'pending'`; `GET /mentorship` mostra `status:'pending'`, `submittedAt`; o `linkedinUrl` fica gravado no perfil. A tela mostra "em revisao".

### MTR-04 — Pedido invalido

**Pre-condicao:** Ana com `status:'none'`.
**Passos:**

1. `linkedinUrl` sem `linkedin.com/in/`.
2. `jobTitle` com 2 e com 81 caracteres.
3. `reason` com 9 e com 501 caracteres.
4. `consent:false`.
   **Resultado esperado:** `[codigo]` 422 `invalid_application` em todos; nada gravado.

### MTR-05 — Pedido duplicado

**Pre-condicao:** Ana `pending` (MTR-03) e Carla `verified`.
**Passos:**

1. Ana repete o pedido.
2. Carla envia um pedido.
   **Resultado esperado:** `[codigo]` 409 `already_requested` nos dois.

### MTR-06 — Admin lista os pedidos

**Pre-condicao:** Ana `pending`; login como admin (`admin.jar`).
**Passos:**

1. `GET $A/admin/reviews`.
   **Resultado esperado:** `[codigo]` 200 com `mentorships[]` contendo o pedido da Ana e `trails[]` contendo a trilha em revisao do Rafael.

### MTR-07 — Rotas admin negadas para nao admin

**Pre-condicao:** Ana logada.
**Passos:**

1. `GET /admin/reviews`.
2. `POST /admin/mentorships/<id>/decision` com `{"decision":"verified"}`.
3. `POST /admin/mentor-trails/<id>/decision` com `{"decision":"approved"}`.
   **Resultado esperado:** `[codigo]` 403 `forbidden` nos tres.

### MTR-08 — Admin aprova o selo

**Pre-condicao:** MTR-03 e `admin.jar`.
**Passos:**

1. `POST $A/admin/mentorships/<id da Ana>/decision` com `{"decision":"verified"}`.
2. Ana: `GET /mentorship`.
3. Ana: `GET /community/mentors`.
   **Resultado esperado:** `[produto]` passo 1: 200. Passo 2: `status:'verified'`. Passo 3: a Ana passa a ser listada como mentora. Um item aparece na central de notificacoes da Ana quando o admin decide (e a recusa mostra o motivo).
   **Comportamento atual:** nada na central de notificacoes (`GET /notifications` sem item novo); a decisao e o motivo so aparecem em `GET /mentorship` e `GET /mentorship/trail`. `[divergencia B]` (item 4)

### MTR-09 — Admin recusa o selo e a janela de 7 dias

**Pre-condicao:** pedido `pending` de outra conta (ex.: Bia).
**Passos:**

1. Admin: `POST /admin/mentorships/<id da Bia>/decision` com `{"decision":"refused"}`.
2. Bia: `GET /mentorship`.
3. Bia: `POST /mentorship/application` imediatamente.
4. No banco, recue a data da decisao/recusa para 8 dias atras (tabela `mentorships`, coluna `decided_at`) e repita o passo 3.
   **Resultado esperado:** `[produto]` passo 2: `status:'refused'` com `retryAvailableAt` (+7 dias). Passo 3: 409 `retry_too_soon`. Passo 4: 201 e `status:'pending'` de novo.

### MTR-10 — Decisao invalida ou sem pedido

**Pre-condicao:** `admin.jar`.
**Passos:**

1. `POST /admin/mentorships/<id>/decision` com `{"decision":"maybe"}`.
2. `POST /admin/mentorships/<id de usuario sem pedido>/decision` com `{"decision":"verified"}`.
   **Resultado esperado:** `[codigo]` passo 1: 422 `invalid_decision`. Passo 2: 404 `mentorship_not_found`.

### MTR-11 — Decidir duas vezes

**Pre-condicao:** pedido ja decidido (MTR-08).
**Passos:**

1. Admin repete a decisao.
   **Resultado esperado:** `[codigo]` 409 `not_pending`.

### MTR-12 — Trilha de mentor so para verificado

**Pre-condicao:** Bia (nao verificada).
**Passos:**

1. `POST $A/mentorship/trail` com `{"name":"Trilha QA","career":"back-end","steps":["Passo 1","Passo 2"]}`.
   **Resultado esperado:** `[codigo]` 403 `not_verified`.

### MTR-13 — Enviar trilha de mentor

**Pre-condicao:** Julia (verificada, sem trilha); `julia.jar`.
**Passos:**

1. Em `/mentoria/trilha`, envie "Cloud na pratica", carreira `cloud`, 3 etapas.
2. `GET /mentorship/trail`.
   **Resultado esperado:** `[codigo]` 201 com `status:'review'`; `GET` devolve `{trail:{id,name,career,steps[],status:'review',submittedAt}}`. Antes do envio, `{trail:null}`.

### MTR-14 — Validacoes e limites da trilha

**Pre-condicao:** Diego (verificado, sem trilha).
**Passos:**

1. `name` com 2 e com 81 caracteres.
2. `steps` vazio, com 13 itens e com item de 81 caracteres.
3. `career: "front-end"` e `career: "xyz"`.
   **Resultado esperado:** `[codigo]` 422 `invalid_trail` em todos. 12 etapas de 80 caracteres e aceito (201).

### MTR-15 — Trilha em revisao bloqueia novo envio

**Pre-condicao:** Rafael (trilha em revisao no seed).
**Passos:**

1. Rafael envia outra trilha valida.
   **Resultado esperado:** `[codigo]` 409 `trail_in_review`.

### MTR-16 — Admin decide a trilha

**Pre-condicao:** `admin.jar`; trilha do Rafael em revisao.
**Passos:**

1. `POST $A/admin/mentor-trails/<id da trilha>/decision` com `{"decision":"adjust"}`.
2. Rafael: `GET /mentorship/trail`.
3. Rafael envia nova trilha valida.
4. Admin decide a nova trilha como `approved`.
5. Admin repete a decisao.
   **Resultado esperado:** `[codigo]` passo 1: 200; passo 2: `status:'adjust'`. Passo 3: 201 (apos decisao pode reenviar). Passo 4: `approved` e `trailsPublished` do Rafael vira 1 em `/community/mentors`. Passo 5: 409 `not_in_review`. Decisao `refused` tambem e aceita.

### MTR-17 — Trilha inexistente

**Pre-condicao:** `admin.jar`.
**Passos:**

1. `POST /admin/mentor-trails/inexistente/decision` com `{"decision":"approved"}`.
   **Resultado esperado:** `[codigo]` 404 `trail_not_found`.

---

## 12. Perfil, privacidade, avatar e conexoes

### PRF-01 — Perfil da Ana

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/perfil`.
2. `GET $A/profile`.
   **Resultado esperado:** `[produto]` 200 com `name`, `avatarUrl:null`, `plan` gratis, `privacy` com as 8 flags todas `true`, `preview{careerName, level, streakDays, xpTotal, xpToNextLevel}`, `situation`, `jobTitle`, `connections{linkedin, github}` e `maxNotificationsPerDay:2`. Para o admin: 409 `onboarding_required`.

### PRF-02 — Privacidade: padrao e persistencia

**Pre-condicao:** Ana.
**Passos:**

1. Abra `/perfil/privacidade` e desligue "Mostrar no ranking".
2. Recarregue a pagina.
3. `PATCH $A/profile/privacy` com `{"showRanking":true}`.
   **Resultado esperado:** `[produto]` o PATCH devolve as 8 flags; a mudanca persiste ao recarregar; um PATCH parcial altera apenas as flags enviadas. Valor nao booleano (`"sim"`) da 422.

### PRF-03 — `showAvatar` desligado

**Pre-condicao:** Ana com avatar enviado (PRF-08) e Bia.
**Passos:**

1. Ana desliga `showAvatar`.
2. Bia: veja posts, respostas e salas da Ana.
3. Ana: veja os mesmos itens.
   **Resultado esperado:** `[produto]` para a Bia, `avatarUrl:null` em posts, respostas e salas da Ana; para a Ana, a propria foto continua visivel. (Se a Ana for mentora: `/community/people/<id>` vira `private`.)

### PRF-04 — `showCareer` desligado

**Pre-condicao:** Ana e Bia.
**Passos:**

1. Ana desliga `showCareer`.
2. Bia: `GET /community/posts` e `GET /community/mentors` (se Ana mentora).
   **Resultado esperado:** `[produto]` `careerId:null` para a Bia; a Ana se ve normalmente.

### PRF-05 — `showStickers` nao tem efeito visivel

**Pre-condicao:** Ana e Bia.
**Passos:**

1. Ana desliga `showStickers` (a API aceita e devolve a flag).
2. Percorra as telas da Bia que exibem a Ana.
   **Resultado esperado:** `[codigo]` nenhuma diferenca visivel (nao ha exibicao de figurinhas de terceiros). Nao abrir bug.

### PRF-06 — Editar "sobre mim"

**Pre-condicao:** Ana.
**Passos:**

1. `PATCH $A/profile/about` com `{"situation":"restarting","jobTitle":"  Dev Jr  "}`.
2. `GET /profile`.
   **Resultado esperado:** `[codigo]` 200 com o perfil; `situation:'restarting'`, `jobTitle:'Dev Jr'` (aparado).

### PRF-07 — "Sobre mim" invalido

**Pre-condicao:** Ana.
**Passos:**

1. `situation:"outro"`.
2. `jobTitle` com 81 caracteres.
   **Resultado esperado:** `[codigo]` 422 `invalid_about`.

### PRF-08 — Enviar avatar

**Pre-condicao:** Ana; MinIO no ar. Gere o corpo com um PNG 1x1:
`printf '{"image":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="}' > png.json`
**Passos:**

1. No web, envie uma foto em `/perfil` (o web recorta para 320x320).
2. Pela API: `curl -b ana.jar -X PUT -H 'content-type: application/json' -d @png.json $A/profile/avatar`.
3. Abra a `avatarUrl` retornada no navegador (sem login).
   **Resultado esperado:** `[codigo]` 200 `{avatarUrl:"http://127.0.0.1:9000/nortly/avatars/<userId>/<ulid>.png"}`; a imagem abre sem autenticacao; `GET /profile` e `/me/summary` trazem a mesma URL.

### PRF-09 — Trocar avatar apaga o objeto antigo

**Pre-condicao:** PRF-08; guarde a URL antiga (U1).
**Passos:**

1. Envie outro avatar (U2).
2. Abra U1 e U2.
   **Resultado esperado:** `[codigo]` U2 abre; U1 deixa de abrir (objeto removido do MinIO); a URL muda a cada envio.

### PRF-10 — Avatar: formatos e conteudo invalidos

**Pre-condicao:** Ana.
**Passos:**

1. `data:image/gif;base64,...`.
2. `data:image/svg+xml;base64,...`.
3. Cabecalho `image/jpeg` com bytes de PNG.
4. Base64 corrompido (`!!!`).
5. Data URL maior que 600.000 caracteres.
6. Sem o campo `image`.
   **Resultado esperado:** `[codigo]` 422 `invalid_avatar` nos casos 1 a 5 (o 6 retorna 422 de corpo invalido); avatar anterior preservado. JPEG e WEBP validos (assinaturas FF D8 FF e RIFF....WEBP) sao aceitos.

### PRF-11 — Remover avatar

**Pre-condicao:** PRF-08.
**Passos:**

1. `DELETE $A/profile/avatar`.
2. Abra a URL antiga.
   **Resultado esperado:** `[codigo]` 200 `{avatarUrl:null}`; `GET /profile` com `avatarUrl:null`; objeto apagado do MinIO.

### PRF-12 — Conectar LinkedIn e GitHub

**Pre-condicao:** Ana sem conexoes.
**Passos:**

1. `POST $A/profile/connections/linkedin`.
2. `POST $A/profile/connections/github`.
3. Repita o passo 1.
   **Resultado esperado:** `[codigo]` `linkedin.com/in/ana` e `@ana`; `showLinkedin` e `showGithub` ligados; chamada repetida devolve a conexao existente.

### PRF-13 — Provider de conexao invalido

**Pre-condicao:** Ana.
**Passos:**

1. `POST /profile/connections/twitter`.
2. `DELETE /profile/connections/twitter`.
   **Resultado esperado:** `[codigo]` 404 nos dois.

### PRF-14 — Desconectar nao desliga a flag

**Pre-condicao:** PRF-12.
**Passos:**

1. `DELETE $A/profile/connections/linkedin`.
2. `GET /profile`.
3. Com a Carla (mentora), repita o `DELETE` e, como outra conta, consulte `GET /community/people/<id da Carla>` e `GET /community/mentors`; abra tambem a tela de privacidade da Carla.
   **Resultado esperado:** `[produto]` `connections.linkedin:null`; o perfil publico do mentor nao mostra link nenhum e a tela de privacidade mostra o item como indisponivel ou desligado.
   **Comportamento atual:** `privacy.showLinkedin` continua `true`. Link antigo visivel em `/community/people/:id` ou na tela e bug; nada visivel e aceitavel (registrar a flag como observacao). `[divergencia C]` leve (item 3)

### PRF-15 — Notificacoes: preferencias

**Pre-condicao:** Ana.
**Passos:**

1. Abra `/perfil/notificacoes`.
2. `GET $A/notifications/preferences`.
   **Resultado esperado:** `[produto]` `{dailyReminder, streakAtRisk, communityReplies, studyRooms, mentors}` todos `true`, `reminderTime` (o do onboarding, ou `19:30` se null), `streakRiskTime:'21:30'` e `maxPerDay:2`.

### PRF-16 — Alterar preferencias

**Pre-condicao:** Ana.
**Passos:**

1. `PATCH /notifications/preferences` com `{"communityReplies":false,"reminderTime":"08:15"}`.
2. `GET` de novo.
   **Resultado esperado:** `[codigo]` apenas essas chaves mudam; persistem apos recarregar.

### PRF-17 — Horario de lembrete invalido

**Pre-condicao:** Ana.
**Passos:**

1. `PATCH` com `reminderTime` `25:00`.
2. Com `9:30`.
   **Resultado esperado:** `[codigo]` 422 `invalid_time` nos dois.

---

## 13. Notificacoes e jobs

### NOT-01 — Centro de notificacoes

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra o sino/centro de notificacoes.
2. `GET $A/notifications`.
   **Resultado esperado:** `[codigo]` 200 com ate 50 itens `{id, kind (streak|community|room|stage), title, body, createdAt, read}`, mais recentes primeiro. `/me/summary.unreadNotifications` = quantidade de itens nao lidos.

### NOT-02 — Marcar como lida

**Pre-condicao:** Ana com notificacao nao lida.
**Passos:**

1. `POST $A/notifications/<id>/read`.
2. `GET /me/summary`.
   **Resultado esperado:** `[codigo]` o item vem com `read:true` e `unreadNotifications` diminui 1.

### NOT-03 — Resposta no seu post notifica

**Pre-condicao:** seed limpo; Ana e Bia; terminal da API visivel.
**Passos:**

1. Bia responde um post da Ana com texto longo (mais de 80 caracteres).
2. Ana: `GET /notifications`.
   **Resultado esperado:** `[codigo]` notificacao `kind:'community'`, titulo "Bia respondeu sua conversa" (nome da Bia), corpo com trecho de ate 80 caracteres; o log do `LogPushSender` mostra `userId`, `kind` e `title` (nunca o corpo).

### NOT-04 — Quando a resposta nao notifica

**Pre-condicao:** Ana e Bia.
**Passos:**

1. Ana responde ao proprio post.
2. Ana desliga `communityReplies` e Bia responde.
3. Ana bloqueia Bia e Bia responde (MOD-10).
   **Resultado esperado:** `[codigo]` nenhuma notificacao nova nos tres casos.

### NOT-05 — Cota de 2 pushes por dia

**Pre-condicao:** seed limpo; Ana com `communityReplies` ligado; Bia, Caio e Duda; terminal visivel.
**Passos:**

1. Tres contas respondem posts da Ana, uma apos a outra, no mesmo dia.
2. Observe o log e `GET /notifications` da Ana.
   **Resultado esperado:** `[produto]` as 3 notificacoes aparecem no centro; apenas as 2 primeiras geram log de push; a 3a e gravada sem push.

### NOT-06 — Marcar notificacao inexistente ou de outro usuario

**Pre-condicao:** Ana e Bia.
**Passos:**

1. Ana: `POST /notifications/inexistente/read`.
2. Bia: `POST /notifications/<id de notificacao da Ana>/read`.
   **Resultado esperado:** `[codigo]` 404 `not_found` nos dois.

### NOT-07 — Lembrete diario (job)

**Pre-condicao:** Ana com `dailyReminder` ligado; terminal visivel.
**Passos:**

1. `PATCH /notifications/preferences` com `reminderTime` = hora atual (Sao Paulo) menos 2 minutos.
2. Aguarde ate 1 minuto (tick do job).
3. `GET /notifications` e confira o log.
   **Resultado esperado:** `[produto]` notificacao `kind:'stage'`, titulo "Hora de estudar"; log do push; `job_finished` no log do job. Dentro do mesmo dia, nao repete.

### NOT-08 — Lembrete diario desligado ou fora da janela

**Pre-condicao:** Ana.
**Passos:**

1. Com `dailyReminder:false` e `reminderTime` = agora, aguarde 2 minutos.
2. Com `dailyReminder:true` e `reminderTime` = 30 min atras (fora da janela de 10 min), aguarde 2 minutos.
   **Resultado esperado:** `[codigo]` nenhuma notificacao de lembrete nos dois casos.

### NOT-09 — Streak em risco (job 21:30 a 21:40)

**Pre-condicao:** relogio entre 21:30 e 21:40 em Sao Paulo (ou ajuste temporariamente o horario do sistema/cron no ambiente de teste); Ana com streak vivo (6) e sem atividade hoje; `streakAtRisk` ligado.
**Passos:**

1. Aguarde o tick do job e consulte `GET /notifications`.
2. Aguarde mais um tick na mesma janela.
   **Resultado esperado:** `[produto]` uma notificacao `kind:'streak'` para a Ana; nao repete no dia. Quem ja contou hoje ou nao tem streak nao recebe; com `streakAtRisk:false` tambem nao.

### NOT-10 — Sala comecando (job)

**Pre-condicao:** Ana pediu lembrete da "Sala Back-end" (SAL-12); no banco ajuste o inicio da sala para daqui a 10 minutos.
**Passos:**

1. Aguarde um tick (ate 1 minuto).
2. `GET /notifications`.
   **Resultado esperado:** `[codigo]` `kind:'room'`, titulo "Sala comecando", corpo "Sala Back-end comeca as HHhMM."; uma unica vez por sala (proximos ticks nao repetem).

### NOT-11 — Sala comecando respeita preferencia

**Pre-condicao:** Ana pediu lembrete e desligou `studyRooms`.
**Passos:**

1. Repita NOT-10.
   **Resultado esperado:** `[codigo]` nenhuma notificacao para a Ana.

### NOT-12 — Preferencia `mentors` sem efeito

**Pre-condicao:** Ana.
**Passos:**

1. Ligue e desligue `mentors` e acione eventos de mentoria (pedido de selo, aprovacao).
   **Resultado esperado:** `[produto]` com `mentors` ligado, a decisao do admin sobre o selo ou a trilha gera item na central; com `mentors` desligado, nao gera.
   **Comportamento atual:** nenhum evento gera notificacao; a preferencia `mentors` nao e usada por nenhum evento. `[divergencia B]` (item 4)

### NOT-13 — Observacao de logs dos jobs

**Pre-condicao:** `JOBS_ENABLED=true`; API rodando ha mais de 5 min.
**Passos:**

1. Acompanhe o terminal da API.
   **Resultado esperado:** `[codigo]` linhas `job_finished` periodicas para renovacao (a cada 5 min), lembrete e sala (todo minuto). Nenhum `job_failed`. Registre qualquer `job_failed` (os jobs reais via cron ainda nao foram verificados em execucao).

---

## 14. IA (curriculo e entrevista)

Para os PDFs de teste, gere (em qualquer editor) um PDF "bom" com texto de mais de 40 caracteres contendo as palavras Experiencia, Projetos, Formacao e Habilidades e pelo menos dois numeros (ex.: "Reduzi o tempo de resposta em 40% e atendi 12 clientes"), um PDF "fraco" com texto curto e sem essas secoes (mas com mais de 40 caracteres), um PDF so de imagem (escaneado), um arquivo `.txt` renomeado para `.pdf`, e um PDF acima de 5 MB.

### IA-01 — Consulta de cota

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/ia`.
2. `GET $A/ai/usage`.
   **Resultado esperado:** `[produto]` 200 `{tier:'free', limit:1, resume:{used:0, remaining:1}, interview:{used:0, remaining:1}}` (a analise salva de 40 dias atras e do mes passado e nao conta). `GET /plans.usage` traz o mesmo calculo.

### IA-02 — Analisar curriculo em PDF

**Pre-condicao:** seed limpo; Ana; PDF "bom".
**Passos:**

1. Em `/ia/curriculo`, envie o PDF.
2. Pela API: `curl -b ana.jar -F file=@bom.pdf $A/ai/resume/analyses`.
   **Resultado esperado:** `[codigo]` 201 `{id, score, suggestions[{id, priority, title, body}], createdAt}`. Score = 50 + 8 por secao encontrada + 6 se houver 2+ numeros (maximo 95); com as 4 secoes e numeros = 88. `/ai/usage`: `resume.used:1`, `remaining:0`. A figurinha `resume` continua desbloqueada.

### IA-03 — Sugestoes por heuristica

**Pre-condicao:** contas com cota (Carla tem 10).
**Passos:**

1. Carla envia o PDF "fraco" (menos de 3 secoes, menos de 2 numeros).
2. Carla envia o PDF "bom".
   **Resultado esperado:** `[codigo]` PDF fraco: sugestoes `s-keywords` (prioridade high), `s-numbers` (medium) e `s-order` (low). PDF bom: apenas `s-order` (low, sempre presente).

### IA-04 — Analise por texto colado e extras

**Pre-condicao:** Carla.
**Passos:**

1. `curl -b carla.jar -F 'text=...texto com secoes e numeros...' -F github=fulano -F 'linkedinText=perfil...' $A/ai/resume/analyses`.
   **Resultado esperado:** `[codigo]` 201; score ganha +4 por extra informado (github e linkedinText), maximo 95.

### IA-05 — GitHub invalido

**Pre-condicao:** Carla.
**Passos:**

1. Envie `github=@@@invalido`.
2. Envie `github=github.com/fulano` e `github=fulano`.
   **Resultado esperado:** `[codigo]` passo 1: 422 `invalid_body`. Passo 2: 201 nos dois formatos.

### IA-06 — Arquivo que nao e PDF

**Pre-condicao:** Carla.
**Passos:**

1. Envie `.txt` no campo `file`.
2. Envie `.txt` renomeado para `.pdf`.
3. Envie `linkedinFile` nao PDF.
   **Resultado esperado:** `[codigo]` 415 `unsupported_file` nos tres (checa mimetype/extensao e a assinatura `%PDF-`).

### IA-07 — Arquivo grande demais

**Pre-condicao:** Carla.
**Passos:**

1. Envie PDF com mais de 5 MB.
2. Envie `text` com 20.001 caracteres.
3. Envie `text` com exatamente 20.000 caracteres.
   **Resultado esperado:** `[produto]` passo 1: 413 `file_too_large`. Passo 2: 413 `text_too_large`. Passo 3: segue o fluxo normal.

### IA-08 — Corpo que nao e multipart

**Pre-condicao:** Carla.
**Passos:**

1. `POST /ai/resume/analyses` com `content-type: application/json` e `{}`.
   **Resultado esperado:** `[codigo]` 422 `invalid_body`.

### IA-09 — PDF ilegivel nao consome cota

**Pre-condicao:** Ana com cota livre (seed limpo); PDF so de imagem; PDF com texto de menos de 40 caracteres.
**Passos:**

1. Envie cada PDF.
2. `GET /ai/usage`.
   **Resultado esperado:** `[produto]` 422 `resume_unreadable` nos dois; `resume.used` continua 0.

### IA-10 — Cota esgotada: ordem das validacoes

**Pre-condicao:** Ana com a cota gratis de curriculo usada (IA-02).
**Passos:**

1. Envie PDF valido.
2. Envie `.txt` no campo `file`.
3. Envie PDF acima de 5 MB.
4. Envie PDF ilegivel.
   **Resultado esperado:** `[codigo]` passo 1: 403 `ai_limit_reached`. Passo 2: 415 `unsupported_file`. Passo 3: 413 `file_too_large` (validacao de arquivo vem antes da cota). Passo 4: 403 `ai_limit_reached` (a cota vem antes do 422 de legibilidade).

### IA-11 — Concorrencia: duas analises com 1 uso restante

**Pre-condicao:** seed limpo; Ana com cota de curriculo livre; PDF bom.
**Passos:**

1. Dispare duas requisicoes `POST /ai/resume/analyses` em paralelo.
2. `GET /ai/usage`.
   **Resultado esperado:** `[produto]` uma 201 e outra 403 `ai_limit_reached`; `resume.used:1`.

### IA-12 — Ultima analise e limpeza

**Pre-condicao:** Ana.
**Passos:**

1. `GET $A/ai/resume/analyses/latest`.
2. `DELETE $A/account/saved-results/resume`.
3. `GET /ai/resume/analyses/latest` e `GET /ai/usage`.
   **Resultado esperado:** `[codigo]` passo 1 devolve `{analysis}` (no seed, a de 40 dias atras; depois de nova analise, a nova). Passo 3: `{analysis:null}` e a cota NAO e devolvida (`used` igual).

### IA-13 — Entrevista: fluxo completo

**Pre-condicao:** seed limpo; Ana (back-end), cota de entrevista livre.
**Passos:**

1. Em `/ia/entrevista`, inicie a entrevista.
2. Em uma pergunta, fique 8 s em silencio e observe a tela; use tambem o botao "Repetir".
3. Responda as 5 perguntas (cada uma com mais de 2 s e menos de 90 s) e conclua.
   **Resultado esperado:** `[produto]` o silencio de 8 s pergunta se a pessoa quer repetir. `POST /ai/interviews` 201 com `{id, questions[5]{id,prompt}, maxAnswerSeconds:90, maxMinutes:10}` (nao consome cota). `POST /ai/interviews/:id/complete` 200 `{id, score, suggestions, createdAt}`; `/ai/usage`: `interview.used:1`. Figurinha `interview` desbloqueada.
   **Comportamento atual:** o web nao detecta silencio de 8 s (o medidor do microfone e so visual); so o botao "Repetir" manual, que conta `repeats` e reinicia o cronometro de 90 s. `[divergencia B]` (item 6)

### IA-14 — Avaliador por duracao

**Pre-condicao:** Carla (cota 10).
**Passos:**

1. Conclua com 5 respostas de 30 s: score = 48 + 4x5 + 4x5 = 88.
2. Conclua com 5 respostas de 1 s: respondidas 0, score 48.
3. Conclua com 3 respostas de 85 s e 2 de 1 s: respondidas 3, equilibradas 0, score 60, com `i-complete` (low).
   **Resultado esperado:** `[produto]` scores conforme a formula (maximo 96); sugestoes `i-direct` (high, cita a pergunta mais longa) e `i-example` (medium) sempre; `i-complete` so quando ha pergunta nao respondida (duracao menor que 2 s). O produto espera nota e sugestoes sobre o conteudo das respostas.
   **Comportamento atual:** `DurationInterviewEvaluator` (adapter falso) da nota so pela duracao: respostas vazias de 60 s e respostas boas de 60 s tem a mesma nota. Registrar. `[divergencia B]` (item 7)

### IA-15 — Respostas parciais aceitas

**Pre-condicao:** entrevista iniciada.
**Passos:**

1. Conclua enviando apenas 2 respostas validas.
   **Resultado esperado:** `[codigo]` 200 com score calculado; consome 1 uso.

### IA-16 — Conclusao invalida

**Pre-condicao:** entrevista iniciada.
**Passos:**

1. `answers: []`.
2. `questionId` que nao pertence a sessao.
3. Mesma `questionId` repetida.
4. `durationSeconds: 91`.
5. `durationSeconds: -1` ou fracionario.
   **Resultado esperado:** `[codigo]` passos 1 a 3: 422 `invalid_answers`. Passos 4 e 5: 422 `invalid_body`.

### IA-17 — Entrevista inexistente, de outro usuario ou ja concluida

**Pre-condicao:** entrevista concluida da Ana (IA-13) e uma pendente da Carla.
**Passos:**

1. Ana: `complete` na entrevista ja concluida.
2. Ana: `complete` na entrevista da Carla.
3. `complete` em id inexistente.
   **Resultado esperado:** `[codigo]` 404 `interview_not_found` nos tres.

### IA-18 — Iniciar nova entrevista descarta a pendente

**Pre-condicao:** Carla com entrevista pendente (E1).
**Passos:**

1. `POST /ai/interviews` (gera E2).
2. `complete` em E1.
   **Resultado esperado:** `[codigo]` E1 responde 404 `interview_not_found`; E2 funciona.

### IA-19 — Cancelar entrevista pendente

**Pre-condicao:** entrevista pendente.
**Passos:**

1. `DELETE $A/ai/interviews/<id>`.
2. Repita.
3. `DELETE` de id alheio ou inexistente.
4. `DELETE` de entrevista ja concluida.
   **Resultado esperado:** `[codigo]` 204 em todos; a pendente propria e apagada (depois disso `complete` da 404), a concluida e as de outros permanecem.

### IA-20 — Cota de entrevista esgotada

**Pre-condicao:** Ana com a cota gratis de entrevista usada (IA-13).
**Passos:**

1. `POST /ai/interviews`.
2. Com outra entrevista pendente de antes, `complete`.
   **Resultado esperado:** `[produto]` 403 `ai_limit_reached` nos dois (o `POST` so confere, nao consome).

### IA-21 — Entrevista exige onboarding

**Pre-condicao:** admin.
**Passos:**

1. `POST /ai/interviews` como admin.
   **Resultado esperado:** `[codigo]` 409 `onboarding_required`.

### IA-22 — Renovacao da cota gratis no mes seguinte

**Pre-condicao:** Ana com cota de curriculo usada neste mes.
**Passos:**

1. No banco, mova a data de criacao do consumo para o mes anterior (tabela `ai_usages`, coluna `occurred_at`).
2. `GET /ai/usage`.
   **Resultado esperado:** `[produto]` `resume.used:0`, `remaining:1` (periodo gratis = mes corrente em Sao Paulo, renova dia 1).

### IA-23 — Limpar resultados de entrevista

**Pre-condicao:** Ana com entrevista concluida.
**Passos:**

1. `GET /account` e veja `savedResults.interview`.
2. `DELETE /account/saved-results/interview`.
3. `DELETE /account/saved-results/outro`.
   **Resultado esperado:** `[codigo]` passo 1: contagem >= 1; passo 2: 200 e contagem 0 (a cota usada nao e devolvida); passo 3: 404.

---

## 15. Plano e assinatura

### PLN-01 — Pagina de planos (gratis)

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Abra `/plano`.
2. `GET $A/plans`.
   **Resultado esperado:** `[produto]` 200 `{priceCents:1990, refundDays:7, limits:{free:1, paid:10}, subscription:{tier:'free', status:'none', ...}, usage:{resume, interview}}`. A tela de plano mostra "Reembolso em 7 dias. Peca pela loja ou pela conta na web", sem botao de reembolso.
   **Comportamento atual:** `refundDays` e so informativo; nao existe fluxo de reembolso. `[divergencia B]` (item 19)

### PLN-02 — Plano da Carla

**Pre-condicao:** seed limpo; Carla.
**Passos:**

1. `GET /plans`.
2. `GET /ai/usage`.
   **Resultado esperado:** `[produto]` `tier:'paid'`, `status:'active'`, `cardLast4:'4242'`, `renewsAt` em ~20 dias, limite 10.

### PLN-03 — Assinar com cartao

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. Em `/plano/pagamento`, pague com cartao final 4242.
2. Pela API: `POST $A/subscription` com `{"method":"card","cardLast4":"4242"}`.
3. `GET /auth/me`, `GET /me/summary`, `GET /ai/usage`.
   **Resultado esperado:** `[produto]` 201 com `tier:'paid'`, `status:'active'`, `renewsAt` = hoje + 1 mes (dia limitado ao fim do mes, ex.: 31/01 vira 28/02). `auth/me.plan` e `summary.plan.aiMonthlyLimit` = paid/10; `/ai/usage`: `limit:10`, `used` zerado.

### PLN-04 — Cartao recusado

**Pre-condicao:** Ana gratis.
**Passos:**

1. Pague com cartao final `0002`.
2. `GET /plans`.
   **Resultado esperado:** `[produto]` 402 `payment_refused`; tela mostra erro; plano continua gratis, nada gravado.

### PLN-05 — Pagamento invalido

**Pre-condicao:** Ana gratis.
**Passos:**

1. `{"method":"card"}` sem `cardLast4`.
2. `{"method":"card","cardLast4":"42"}` e `"abcd"`.
3. `{"method":"boleto"}`.
   **Resultado esperado:** `[codigo]` 422 `invalid_payment` nos tres casos (o schema de pagamento usa esse `code` para qualquer falha de validacao, inclusive `method` desconhecido).

### PLN-06 — Pix pela API

**Pre-condicao:** Ana gratis.
**Passos:**

1. `POST /subscription` com `{"method":"pix"}` (o cardLast4 e ignorado).
   **Resultado esperado:** `[codigo]` 201, plano pago. O web nao tem tela de Pix (observacao, item 20).

### PLN-07 — Assinar duas vezes

**Pre-condicao:** Ana paga.
**Passos:**

1. `POST /subscription` de novo.
   **Resultado esperado:** `[codigo]` 409 `already_subscribed`.

### PLN-08 — Usos anteriores nao contam apos assinar

**Pre-condicao:** seed limpo; Ana usa a cota gratis de curriculo (IA-02), `used:1`.
**Passos:**

1. Assine (PLN-03).
2. `GET /ai/usage`.
   **Resultado esperado:** `[produto]` `resume.used:0`, `remaining:10` (o periodo novo comeca na assinatura).

### PLN-09 — Cancelar assinatura

**Pre-condicao:** Ana paga.
**Passos:**

1. `DELETE $A/subscription`.
2. `GET /plans`, `GET /ai/usage`.
   **Resultado esperado:** `[produto]` 200 com `status:'canceling'`; `tier` continua `paid` e limite 10 ate `renewsAt`.

### PLN-10 — Cancelar sem assinatura

**Pre-condicao:** Ana gratis.
**Passos:**

1. `DELETE /subscription`.
2. `PATCH /subscription` com `{"cancelAtPeriodEnd":false}`.
   **Resultado esperado:** `[codigo]` 409 `not_subscribed` nos dois.

### PLN-11 — Desfazer cancelamento

**Pre-condicao:** assinatura em `canceling`.
**Passos:**

1. `PATCH $A/subscription` com `{"cancelAtPeriodEnd":false}`.
2. `PATCH` com `{"cancelAtPeriodEnd":true}`.
   **Resultado esperado:** `[codigo]` passo 1: 200, `status:'active'`. Passo 2: 422 `invalid_body`.

### PLN-12 — Assinar enquanto cancelando

**Pre-condicao:** assinatura `canceling` dentro do periodo.
**Passos:**

1. `POST /subscription`.
   **Resultado esperado:** `[codigo]` 409 `already_subscribed`.

### PLN-13 — Vencimento de assinatura cancelada

**Pre-condicao:** Ana com assinatura `canceling` e um uso de IA dentro do mes corrente.
**Passos:**

1. No banco, em `subscriptions`, ponha `renews_at` da Ana no passado.
2. Sem esperar o job, `GET /plans` e `GET /ai/usage`.
   **Resultado esperado:** `[produto]` vira gratis na hora: `tier:'free'`, `status:'none'`; `limit:1` e `used` voltando a contar os usos do mes corrente (se ja houve 1 uso, `remaining:0`).

### PLN-14 — Renovacao pelo job (cartao aprovado)

**Pre-condicao:** Carla paga e ativa; terminal visivel.
**Passos:**

1. No banco, `renews_at` da Carla = 1 minuto atras.
2. Aguarde o tick (ate 5 min).
3. `GET /plans` como Carla.
   **Resultado esperado:** `[codigo]` `renewsAt` avancou 1 mes; continua paga; `job_finished` no log.

### PLN-15 — Renovacao recusada

**Pre-condicao:** uma conta paga que nao seja a Carla (para nao perder o cenario do seed). A assinatura nao nasce com `0002` (a API recusa), entao use o banco: altere o final do cartao da assinatura dessa conta para `0002` e `renews_at` para o passado.
**Passos:**

1. Aguarde o tick do job.
2. `GET /plans` da conta.
   **Resultado esperado:** `[codigo]` assinatura encerrada e plano gratis (`tier:'free'`, `status:'none'`).

### PLN-16 — Assinatura ativa vencida segue paga ate o job

**Pre-condicao:** assinatura `active` com `renews_at` no passado; pare os jobs (`JOBS_ENABLED=false`) ou consulte antes do tick.
**Passos:**

1. `GET /plans`.
   **Resultado esperado:** `[codigo]` continua `paid` ate o job cobrar.

### PLN-17 — Sem sessao

**Pre-condicao:** deslogado.
**Passos:**

1. `GET /plans`, `POST /subscription`, `DELETE /subscription`.
   **Resultado esperado:** `[codigo]` 401 `unauthenticated`.

---

## 16. Conta (exclusao e expurgo)

### CTA-01 — Dados da conta

**Pre-condicao:** seed limpo; Ana.
**Passos:**

1. `GET $A/account`.
   **Resultado esperado:** `[codigo]` `{name, email, phone:'+5511999990000', provider, passwordChangedAt, blocked[], savedResults:{resume:1, interview:0}}`.

### CTA-02 — Confirmacao obrigatoria

**Pre-condicao:** conta descartavel (`qa.novo@nortly.dev`).
**Passos:**

1. `DELETE /account` com `{"confirmation":"excluir"}`.
2. Com `{"confirmation":"EXCLUIR!"}`.
3. Sem corpo.
   **Resultado esperado:** `[codigo]` 422 `confirmation_required` nos casos 1 e 2 (case-sensitive); caso 3 retorna 4xx no formato padrao. A conta segue ativa.

### CTA-03 — Excluir a conta

**Pre-condicao:** conta descartavel logada, com post, resposta, curtida, bloqueio, presenca em sala e sala criada.
**Passos:**

1. `DELETE /account` com `{"confirmation":" EXCLUIR "}` (o texto e aparado).
2. Veja a resposta e os cookies.
   **Resultado esperado:** `[produto]` 200 `{ok:true, purgeWithinDays:30}`; cookies limpos; no web volta para `/entrar`.

### CTA-04 — Efeitos imediatos da exclusao

**Pre-condicao:** CTA-03 executado (guarde os cookies antigos antes).
**Passos:**

1. Com o access antigo: `GET /auth/me`, `GET /me/summary`.
2. Refresh com o refresh antigo.
3. Login com o e-mail e a senha.
   **Resultado esperado:** `[codigo]` passos 1 e 2: 401. Passo 3: 401 `invalid_credentials`.

### CTA-05 — Dados liberados e comunidade

**Pre-condicao:** CTA-03; Bia.
**Passos:**

1. Cadastre uma conta nova com o mesmo e-mail e telefone.
2. Bia: veja o feed, o detalhe do post, as salas e o ranking.
   **Resultado esperado:** `[codigo]` passo 1: 200 (e-mail e telefone livres). Passo 2: post sumido do feed e detalhe `removed`; salas abertas criadas pela conta canceladas (`cancelled`, 410 no join); presenca removida; a conta nao aparece no ranking; notificacoes em que ela era atora sumiram da Bia.

### CTA-06 — Exclusao encerra assinatura e avatar

**Pre-condicao:** conta descartavel com plano pago e avatar.
**Passos:**

1. Exclua a conta.
2. Abra a URL antiga do avatar; confira o banco (`subscriptions`).
   **Resultado esperado:** `[codigo]` assinatura encerrada; objeto do avatar removido do MinIO (URL nao abre mais).

### CTA-07 — OAuth apos exclusao cria conta nova

**Pre-condicao:** conta criada por OAuth com dica (AUTH-09) e depois excluida.
**Passos:**

1. `POST /auth/oauth/google` com a mesma dica.
   **Resultado esperado:** `[codigo]` nova conta (`id` diferente, `onboardingCompleted:false`), pois as identidades OAuth foram apagadas.

### CTA-08 — Expurgo apos 30 dias

**Pre-condicao:** conta excluida (CTA-03); terminal visivel.
**Passos:**

1. No banco, ponha `closed_at` do usuario ha 31 dias.
2. Aguarde o job das 03:15 (ou ajuste o horario do cron no ambiente de teste) e observe `job_finished`.
3. Procure o usuario no banco.
   **Resultado esperado:** `[produto]` usuario removido em cascata, incluindo respostas de terceiros nos posts dele; com `closed_at` ha 29 dias o usuario NAO e removido.

### CTA-09 — Reset de senha pela conta

**Pre-condicao:** Ana; terminal visivel.
**Passos:**

1. Em `/perfil`, acione "Redefinir senha" (`POST /account/password-reset`, autenticado, sem corpo).
2. Repita pela API com `POST $A/account/password-reset` logado numa conta so OAuth (AUTH-06).
   **Resultado esperado:** `[produto]` passo 1: 200 `{ok:true}`, e-mail no log do `LogMailer` com link `redefinir-senha?token=`; o link abre uma tela que troca a senha. Passo 2: 409 `no_password` `[codigo]`.
   **Comportamento atual:** a rota `/redefinir-senha` no web e o endpoint que consome o token nao existem (ver AUTH-22). `[divergencia B]` (item 5)

### CTA-10 — Bloqueados na conta

**Pre-condicao:** Ana bloqueou Bia.
**Passos:**

1. `GET /account`.
2. `DELETE /account/blocks/<id da Bia>`.
   **Resultado esperado:** `[codigo]` `blocked[]` com `{id, name}` e depois lista vazia; desbloquear quem nao esta bloqueado da 404.

### CTA-11 — Guard consulta o banco a cada requisicao

**Pre-condicao:** conta A logada com o access ainda valido (menos de 15 min).
**Passos:**

1. Por outra aba, a mesma conta executa `DELETE /account`.
2. Na primeira aba, chame `GET /me/summary` com o access antigo.
   **Resultado esperado:** `[codigo]` 401 imediato, sem esperar o access expirar.

---

## 17. Health e erros gerais

### GER-01 — Health

**Pre-condicao:** API no ar.
**Passos:**

1. `curl $A/health`.
   **Resultado esperado:** `[codigo]` 200 `{status:'ok'}` sem autenticacao.

### GER-02 — Readiness

**Pre-condicao:** API no ar.
**Passos:**

1. `curl -i $A/health/ready`.
2. `docker compose stop postgres` e repita.
3. `docker compose start postgres`.
   **Resultado esperado:** `[codigo]` passo 1: 200 `{status:'ready'}`. Passo 2: 503 `not_ready`. Passo 3: volta a 200.

### GER-03 — Rota inexistente

**Pre-condicao:** nenhuma.
**Passos:**

1. `curl -i $A/rota/que/nao/existe`.
   **Resultado esperado:** `[codigo]` 404 em JSON `{code, message}`; nao 500 nem HTML.

### GER-04 — JSON invalido e corpo ausente

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST /auth/login` com corpo `{` e header JSON.
2. `POST /community/posts` (autenticado) sem corpo.
   **Resultado esperado:** `[codigo]` 4xx no formato `{code, message}` nos dois, nunca 500.

### GER-05 — Formato do 422

**Pre-condicao:** nenhuma.
**Passos:**

1. `POST /auth/login` com `{"email":1}`.
   **Resultado esperado:** `[codigo]` 422 `invalid_body` e `details` com as issues do zod (caminho e mensagem de cada campo).

### GER-06 — Logs nao vazam segredos

**Pre-condicao:** `LOG_LEVEL` padrao; terminal visivel.
**Passos:**

1. Faca login, refresh e chame `GET /x?token=segredo123`.
2. Procure no log a senha, o JWT, o refresh e o valor `segredo123`.
   **Resultado esperado:** `[codigo]` `cookie`, `authorization` e `set-cookie` aparecem redigidos; `token` na query string mascarado; nenhuma senha, JWT ou refresh em texto claro.

### GER-07 — Cookies de sessao

**Pre-condicao:** login da Ana.
**Passos:**

1. Inspecione `Set-Cookie` do login (`curl -i`).
   **Resultado esperado:** `[codigo]` `nortly_access` HttpOnly, Path=/, ~900 s; `nortly_refresh` HttpOnly, ~30 dias, Path=`/api/auth`. Com `NODE_ENV=production` e `AUTH_COOKIE_SECURE=false` a API nao sobe.

### GER-08 — Sem limite de tentativas

**Pre-condicao:** nenhuma.
**Passos:**

1. Faca 30 logins errados seguidos para a mesma conta.
   **Resultado esperado:** `[codigo]` todos 401 `invalid_credentials`; nenhum 429 (nao ha rate limit, ver Observacoes aceitas).

---

## 18. Telas e estados gerais (TEL)

### TEL-01 — Rota inexistente mostra 404

**Pre-condicao:** Ana logada no web.
**Passos:**

1. Abra `/nao-existe`.
2. Abra `/tarefas/zzz`.
3. Toque em "Voltar a trilha".
   **Resultado esperado:** `[design]` as duas rotas mostram "Pagina nao encontrada", "O endereco nao existe ou foi movido. Seu progresso esta salvo." e o botao "Voltar a trilha", que leva a `/`. Nunca tela em branco nem erro cru.

### TEL-02 — Sem conexao e retomada

**Pre-condicao:** Ana logada no web; API rodando com `npm run dev`.
**Passos:**

1. Pare a API (`Ctrl+C` no `npm run dev`).
2. Navegue por Home, trilha, ranking, comunidade e perfil.
3. Suba a API de novo.
4. Toque em "Tentar de novo" em cada tela.
   **Resultado esperado:** `[web]` cada tela com dados mostra "Sem conexao", "Nao conseguimos falar com o servidor..." e "Tentar de novo". Com a API de volta, "Tentar de novo" recarrega os dados sem reload da pagina.

### TEL-03 — Sessao expirada

**Pre-condicao:** Ana logada no web.
**Passos:**

1. No DevTools, apague os cookies `nortly_access` e `nortly_refresh`.
2. Navegue para outra tela.
3. Toque em "Entrar de novo" e faca login.
   **Resultado esperado:** `[web]` o web leva a `/sessao-expirada` com "Sua sessao expirou". "Entrar de novo" leva a `/entrar`. Depois de entrar, volta ao app.

### TEL-04 — Refresh silencioso

**Pre-condicao:** Ana logada no web; DevTools aberto na aba Network.
**Passos:**

1. Apague so o cookie `nortly_access`.
2. Navegue para outra tela.
   **Resultado esperado:** `[web]` a tela carrega normalmente, sem passar por `/entrar`. O Network mostra 401, depois `POST /api/auth/refresh` 200 e a chamada original repetida.

### TEL-05 — Refresh em paralelo usa uma chamada so

**Pre-condicao:** Ana logada no web; Network aberto.
**Passos:**

1. Apague so o cookie `nortly_access`.
2. Abra `/` (a Home dispara varias chamadas ao mesmo tempo).
   **Resultado esperado:** `[web]` um unico `POST /api/auth/refresh` no Network; todas as chamadas sao repetidas e a Home carrega completa.

### TEL-06 — Familia de refresh revogada

**Pre-condicao:** Ana logada no web; acesso ao banco.
**Passos:**

1. No banco, `UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = <ana>`.
2. Apague o cookie `nortly_access`.
3. Navegue para outra tela.
   **Resultado esperado:** `[web]` o refresh devolve 401 e o web leva a `/sessao-expirada`.

### TEL-07 — Conta fechada em outra aba

**Pre-condicao:** conta descartavel (`qa.novo@nortly.dev`, ONB-08) logada em duas abas.
**Passos:**

1. Na aba 1, feche a conta (`DELETE /account`, CTA-03).
2. Na aba 2, navegue para outra tela.
   **Resultado esperado:** `[web]` a aba 2 vai para `/sessao-expirada` (o `AuthGuard` recusa conta fechada). Nenhuma tela com dados da conta fechada. `[codigo]` o guard consulta o banco a cada requisicao (CTA-11).

### TEL-08 — Logout em outra aba

**Pre-condicao:** Ana logada em duas abas.
**Passos:**

1. Na aba 1, saia pelo botao de sair.
2. Na aba 2, navegue para outra tela.
   **Resultado esperado:** `[web]` a aba 2 vai para `/sessao-expirada` ou `/entrar`, nunca para uma tela com dados.

### TEL-09 — Estados vazios

**Pre-condicao:** banco limpo ou carreira sem posts; conta nova (ONB-08) sem atividade.
**Passos:**

1. Abra a comunidade de uma carreira sem posts.
2. Abra a central de notificacoes vazia.
3. Abra a lista de salas sem nenhuma sala.
4. Abra `/album` com 0 figurinhas desbloqueadas.
5. Abra `/ranking` em uma semana sem ninguem.
   **Resultado esperado:** `[design]` a comunidade mostra "Ninguem postou ainda por aqui" e "Escrever a primeira conversa". Notificacoes, album e ranking vazios mostram estado vazio com texto, sem tela em branco. Sala vazia: "Lotada, indisponivel e vazia" e parcial no MVP (cobertura do MVP); registre o que aparece.

### TEL-10 — Estado de carregamento

**Pre-condicao:** Ana logada no web; DevTools em "Slow 3G".
**Passos:**

1. Navegue por todas as rotas autenticadas.
   **Resultado esperado:** `[design]` cada tela mostra estado de carregamento enquanto espera os dados. Nunca tela em branco, nunca "undefined".

### TEL-11 — Erro de mutation vira toast

**Pre-condicao:** Ana logada em `/comunidade`.
**Passos:**

1. Escreva um post e pare a API.
2. Toque em publicar.
   **Resultado esperado:** `[web]` toast "Nao deu para publicar. Seu texto continua aqui: tente de novo." e o texto permanece no campo. Nunca tela quebrada.

---

## 19. Onboarding no web (ONW)

O rascunho fica em `localStorage`, chave `nortly-onboarding-draft`. Ordem dos passos: apelido, nivel, ponto de partida, objetivo, carreiras ou quiz de descoberta, carreira, resumo, lembrete e conta.

### ONW-01 — Rascunho persiste ao recarregar

**Pre-condicao:** deslogado; `localStorage` limpo.
**Passos:**

1. Avance ate o passo 4 do onboarding.
2. Recarregue a pagina.
   **Resultado esperado:** `[web]` volta no passo 4, com as respostas dos passos anteriores preservadas.

### ONW-02 — Voltar mantem a resposta anterior

**Pre-condicao:** deslogado; onboarding no passo 5.
**Passos:**

1. Volte um passo por vez ate o primeiro.
2. Avance de novo.
   **Resultado esperado:** `[web]` em cada passo a resposta anterior continua selecionada. Voltar remove o ultimo passo do historico.

### ONW-03 — Sair do quiz e retomar

**Pre-condicao:** deslogado; quiz de descoberta aberto.
**Passos:**

1. Responda ate a pergunta 3 e saia da tela.
2. Volte a URL do onboarding.
   **Resultado esperado:** `[design]` retoma na pergunta 3, nao na 1 (arquitetura de telas: quem sai do quiz retoma da ultima pergunta).

### ONW-04 — Refazer o quiz

**Pre-condicao:** quiz respondido ate as sugestoes.
**Passos:**

1. Toque em "Refazer" nas sugestoes.
   **Resultado esperado:** `[web]` as respostas sao zeradas e o quiz volta a pergunta 1.

### ONW-05 — Carreira em preparacao

**Pre-condicao:** onboarding no passo de carreiras; `front-end` nao publicada.
**Passos:**

1. Abra o detalhe de `front-end`.
2. Anonimo: toque em "lista de espera".
3. Logado (Ana, fora do onboarding): repita pela API ou pela tela.
   **Resultado esperado:** `[produto]` carreira sem trilha publicada aparece "em preparacao" e nao pode ser escolhida: sem botao de escolher, so "lista de espera". `[codigo]` anonimo recebe 200 e nada e gravado; logado grava a inscricao.

### ONW-06 — Apelido: limites

**Pre-condicao:** deslogado; passo do apelido.
**Passos:**

1. Digite 1 caractere.
2. Digite 25 caracteres.
3. Digite 24 caracteres com acento e emoji.
4. Digite so espacos.
   **Resultado esperado:** `[produto]` apelido de 2 a 24 caracteres, com trim. Passo 1: erro "Diga como quer ser chamado(a).". Passo 2: erro "Use ate 24 letras.". Passo 3: aceito (veja a borda do emoji em BRD-06). Passo 4: erro, pois o trim deixa o campo vazio.

### ONW-07 — Lembrete: horario e permissao

**Pre-condicao:** deslogado; passo do lembrete.
**Passos:**

1. Informe horario custom `24:00`; depois `23:59`.
2. Ative o lembrete e negue a permissao de notificacao do navegador.
3. Toque em "continuar mesmo assim".
4. Em outro teste, toque em "pular" e termine o cadastro.
5. Abra a tela de notificacoes.
   **Resultado esperado:** `[web]` `24:00` invalido e `23:59` valido. Permissao negada mostra aviso e "continuar mesmo assim" segue sem travar. `[produto]` permissao negada nao trava o app e mostra aviso discreto. "Pular" envia `reminderTime: null` e a tela de notificacoes mostra sem horario.

### ONW-08 — Limpar localStorage no meio

**Pre-condicao:** deslogado; onboarding no passo 4.
**Passos:**

1. Limpe o `localStorage` no DevTools.
2. Recarregue a pagina.
   **Resultado esperado:** `[web]` volta ao passo 1, sem erro.

### ONW-09 — Concluir o cadastro limpa o rascunho

**Pre-condicao:** onboarding completo ate o passo de conta; e-mail e celular livres.
**Passos:**

1. Crie a conta.
2. Confira o `localStorage` e a URL final.
   **Resultado esperado:** `[web]` `localStorage` sem a chave `nortly-onboarding-draft`. `[produto]` a primeira tarefa abre direto depois do cadastro. Destino observado: `/tarefas/<primeira>` ou `/` (registrar; veja divergencia 17, `[divergencia B]` se for `/`).

### ONW-10 — Redirecionamentos de /cadastro e /onboarding

**Pre-condicao:** deslogado; depois Ana logada.
**Passos:**

1. Deslogado: abra `/cadastro`.
2. Logada com onboarding concluido: abra `/onboarding`.
   **Resultado esperado:** `[produto]` `/cadastro` redireciona para `/onboarding` (fluxo v2, `[divergencia A]` item 16). `[web]` `/onboarding` logado com onboarding concluido redireciona para `/`.

### ONW-11 — Celular obrigatorio no formulario

**Pre-condicao:** passo de conta do onboarding.
**Passos:**

1. Deixe o celular vazio e envie.
2. Informe celular em formato invalido e envie.
   **Resultado esperado:** `[produto]` celular e obrigatorio. `[web]` erro no formulario antes de chamar a API (sem requisicao no Network).

### ONW-12 — E-mail ja cadastrado preserva o rascunho

**Pre-condicao:** onboarding completo ate a conta.
**Passos:**

1. Informe `ana@nortly.dev` e envie.
2. Corrija para um e-mail livre e envie.
   **Resultado esperado:** `[web]` mensagem clara de e-mail ja cadastrado no passo de conta; o rascunho e preservado e nao volta ao passo 1. Com o e-mail corrigido, o cadastro conclui.

---

## 20. Acessibilidade, tema e responsivo (ACE)

### ACE-01 — Barra de navegacao

**Pre-condicao:** Ana logada.
**Passos:**

1. Inspecione a barra inferior no DevTools.
2. Navegue entre os destinos.
   **Resultado esperado:** `[design]` todos os destinos tem `aria-label`; a aba ativa tem texto, nao so cor (fundamentos: nunca so cor, nunca so icone).

### ACE-02 — Teclado

**Pre-condicao:** Ana logada; tarefa aberta no quiz.
**Passos:**

1. Use so o teclado: Tab pelas opcoes do quiz e pelo botao "Verificar"; Enter confirma.
2. Abra denuncia, bloqueio, criar sala e confirmar fim do timer; feche cada folha com Esc.
   **Resultado esperado:** `[design]` Tab percorre opcoes e botao na ordem visual, Enter confirma e Esc fecha as folhas.

### ACE-03 — Estados com icone e palavra

**Pre-condicao:** Ana com tarefas feitas e uma resposta errada.
**Passos:**

1. Confira tarefa concluida, resposta errada e chips em todas as telas.
   **Resultado esperado:** `[design]` tarefa "Concluida" com check; resposta errada com X e texto; chips sempre com palavra. Nunca so cor, nunca so icone.

### ACE-04 — Contraste

**Pre-condicao:** Ana logada; tema claro.
**Passos:**

1. Com Lighthouse ou inspecao de cor, verifique a trilha, o bloco de nivel e o botao principal.
   **Resultado esperado:** `[design]` texto escuro sobre teal e brasa, nunca branco. Contraste minimo 4,5:1 em texto e 3:1 em controle.

### ACE-05 — Um botao principal por tela

**Pre-condicao:** Ana logada.
**Passos:**

1. Percorra as telas principais e conte os botoes principais (com degrau).
   **Resultado esperado:** `[design]` um botao principal por tela.

### ACE-06 — Tema escuro

**Pre-condicao:** Ana logada.
**Passos:**

1. Alterne para o tema escuro.
2. Recarregue a pagina.
3. Percorra todas as telas.
   **Resultado esperado:** `[web]` o tema persiste (`localStorage` `nortly-theme`, `data-theme="dark"` no `<html>`). `[design]` todas as telas legiveis e nenhum bloco branco vazado.

### ACE-07 — Largura de 375 px

**Pre-condicao:** DevTools com largura 375 px.
**Passos:**

1. Percorra todas as rotas autenticadas.
2. Abra uma folha (denuncia, criar sala).
   **Resultado esperado:** `[design]` sem rolagem horizontal; a barra flutuante nao cobre o ultimo no da trilha; as folhas abrem por cima.

### ACE-08 — Largura de 1440 px contra as pranchas

**Pre-condicao:** `nortly-web` rodando; largura 1440 px.
**Passos:**

1. Rode `npm run design:compare` no web ou compare cada tela com `design-source/web/<tela>.png`.
   **Resultado esperado:** `[design]` layout, copy e elementos conferem com a prancha. Diferencas por regra v2 (por exemplo Apple no login) entram como divergencia A, nao como bug.

### ACE-09 — Zoom de 200%

**Pre-condicao:** Ana logada; zoom do navegador em 200%.
**Passos:**

1. Percorra as telas principais.
   **Resultado esperado:** `[design]` texto nao e cortado e os botoes continuam clicaveis.

### ACE-10 — Foco visivel

**Pre-condicao:** Ana logada.
**Passos:**

1. Navegue com Tab por Home, trilha, quiz, comunidade e perfil.
   **Resultado esperado:** `[design]` todo controle mostra foco visivel.

---

## 21. Copy, formatacao e idioma (CPY)

### CPY-01 — Nenhuma chave de traducao crua

**Pre-condicao:** Ana logada.
**Passos:**

1. Percorra todas as rotas, inclusive estados de erro e vazio.
2. Procure com Ctrl+F por padroes como `community.feed.title`.
   **Resultado esperado:** `[web]` nenhuma chave de traducao aparece na tela.

### CPY-02 — Formato de numeros, preco e datas

**Pre-condicao:** Ana logada; XP acima de 1.000 (conta com XP alto) ou ranking com valores grandes.
**Passos:**

1. Confira XP, preco do plano, horario das salas e datas relativas.
   **Resultado esperado:** `[design]` XP com ponto de milhar (`1.240 XP`); preco `R$ 19,90`; horario `19h30` nas salas; datas relativas "ha 20 min" e "ontem, 19h15".

### CPY-03 — Nunca valores tecnicos na tela

**Pre-condicao:** Ana logada.
**Passos:**

1. Em cada tela, procure com Ctrl+F por "undefined", "null", "NaN" e "[object Object]".
   **Resultado esperado:** `[web]` nenhuma ocorrencia em nenhuma tela.

### CPY-04 — Textos do produto presentes

**Pre-condicao:** Ana logada.
**Passos:**

1. Confira cada texto na tela indicada: "Sem audio e sem video" nas salas; "Seja gentil. Denuncias sao analisadas em ate 48 h." no composer; "Seu arquivo ja foi apagado..." no resultado do curriculo; "O audio nao e guardado" na entrevista; "Reembolso em 7 dias" e "Cancele quando quiser" no plano; "No maximo 2 por dia" em notificacoes; "dados apagados em ate 30 dias" na exclusao.
   **Resultado esperado:** `[produto]` os sete textos aparecem nas telas indicadas. Texto ausente e bug de copy.

### CPY-05 — Copy de privacidade coerente com v2

**Pre-condicao:** Ana logada; conta nova no onboarding.
**Passos:**

1. Leia os textos de privacidade no onboarding, no cadastro, no perfil, em Privacidade, no ranking e no shell.
   **Resultado esperado:** `[produto]` todas as telas dizem "publico" ("Seu perfil comeca publico. Da para mudar depois."; "Tudo comeca ligado."). `[divergencia A]` qualquer "privado por padrao" ou chip "Perfil privado" com tudo ligado e copy desatualizada do design v0.3: registrar, nao abrir bug de regra (item 1).

### CPY-06 — Plural e genero

**Pre-condicao:** Ana logada.
**Passos:**

1. Confira contagens com 1 e com 2 (respostas, curtidas, pessoas).
2. Confira "mentor(a)" e "chamado(a)".
   **Resultado esperado:** `[design]` "1 resposta" e "2 respostas"; "mentor(a)"; "chamado(a)".

### CPY-07 — Acentuacao

**Pre-condicao:** Ana logada.
**Passos:**

1. Leia todo texto visivel de cada tela.
   **Resultado esperado:** `[web]` acentuacao correta em todo texto visivel.

---

## 22. Dados de borda (BRD)

### BRD-01 — Post no limite de 1.000 caracteres

**Pre-condicao:** Ana logada em `/comunidade`.
**Passos:**

1. Publique um post com exatamente 1.000 caracteres.
2. Tente publicar um post com 1.001 caracteres.
   **Resultado esperado:** `[produto]` passo 1 publica. Passo 2: `[web]` erro local "Use ate 1.000 caracteres." e nenhuma chamada a API.

### BRD-02 — Post com emoji no limite

**Pre-condicao:** Ana logada.
**Passos:**

1. Publique um post com 999 caracteres mais 1 emoji (o emoji conta 2 unidades em JS).
   **Resultado esperado:** `[produto]` o produto fala em "caracteres". Observe se o web ou a API recusam e registre o comportamento (observar e registrar).

### BRD-03 — Post so com espacos

**Pre-condicao:** Ana logada.
**Passos:**

1. Tente publicar so espacos.
2. Tente publicar so quebras de linha.
   **Resultado esperado:** `[web]` erro local nos dois casos, sem chamada a API.

### BRD-04 — Post com link e com HTML

**Pre-condicao:** Ana logada.
**Passos:**

1. Publique um post com uma URL.
2. Publique um post com `<script>alert(1)</script>` e outro com HTML (`<b>negrito</b>`).
   **Resultado esperado:** `[produto]` o produto aceita "so links" (sem imagem). Registre se a URL vira link clicavel (observar e registrar). `[codigo]` script e HTML aparecem como texto literal, nunca renderizados.

### BRD-05 — Acentos, emoji e RTL

**Pre-condicao:** Ana logada.
**Passos:**

1. Publique um post com acentos, emoji e texto RTL (arabe ou hebraico).
   **Resultado esperado:** `[web]` o texto e exibido exatamente como digitado, no feed e no detalhe.

### BRD-06 — Apelido e nome de sala nos limites

**Pre-condicao:** onboarding ou criacao de sala.
**Passos:**

1. Apelido com 24 caracteres, com emoji e com acento.
2. Nome de sala com 3 e com 60 caracteres.
3. Nome de sala com 2 e com 61 caracteres.
   **Resultado esperado:** `[produto]` apelido de 24 aceito (registre a contagem do emoji). Nome de sala de 3 a 60 aceito; 2 e 61 recusados localmente pelo web, sem chamada a API.

### BRD-07 — Curriculo em PDF no limite de 5 MB

**Pre-condicao:** Carla (cota 10); PDFs de teste de exatos 5 x 1024 x 1024 bytes e de 5 MB mais 1 byte.
**Passos:**

1. Envie o PDF de exatamente 5 MB.
2. Envie o PDF de 5 MB + 1 byte pela tela.
3. Force o envio do segundo pela API.
   **Resultado esperado:** `[produto]` passo 1 aceito. Passo 2: `[web]` recusado localmente ("ate 5 MB"). Passo 3: `[codigo]` 413 `file_too_large`.

### BRD-08 — Curriculo em texto e PDF ilegivel

**Pre-condicao:** Carla (cota 10); anote `GET /ai/usage`.
**Passos:**

1. Envie `text` com 20.000 caracteres.
2. Envie `text` com 20.001 caracteres.
3. Envie `text` com 39 caracteres legiveis.
4. Envie um PDF escaneado sem camada de texto.
5. Envie um PDF protegido por senha.
6. Compare `GET /ai/usage` depois de cada falha.
   **Resultado esperado:** `[codigo]` passo 1 aceito; passo 2: 413 `text_too_large`; passos 3 a 5: `resume_unreadable`. `[produto]` falha de analise nao consome o uso: a cota fica intacta nos passos 3 a 5.

### BRD-09 — Texto renomeado para PDF

**Pre-condicao:** Carla.
**Passos:**

1. Renomeie um `.txt` para `.pdf` e envie pela tela.
2. Envie o mesmo arquivo pela API.
   **Resultado esperado:** `[codigo]` o web pode aceitar pelo nome; a API responde 415 ou `resume_unreadable`. Registre qual (observar e registrar).

### BRD-10 — Cartao: formatos

**Pre-condicao:** Ana gratis; `/plano/pagamento`.
**Passos:**

1. Digite cartao com espacos, com letras e com 15 digitos.
2. Pague com `4000 0000 0000 0002`.
3. Pague com `4242 4242 4242 4242`.
   **Resultado esperado:** `[web]` passo 1: erro local. `[produto]` passo 2: recusado pelo gateway com "Nada foi cobrado". Passo 3: aprovado, plano pago.

### BRD-11 — Horario de lembrete sem zero

**Pre-condicao:** onboarding ou `/perfil/notificacoes`.
**Passos:**

1. Informe `7:30`; depois `07:30`.
   **Resultado esperado:** `[web]` `7:30` invalido; `07:30` valido.

### BRD-12 — Avatar: formatos e tamanho

**Pre-condicao:** Ana logada; MinIO no ar.
**Passos:**

1. Envie PNG 1 x 1.
2. Envie imagem de 10 MB.
3. Envie GIF animado.
4. Envie SVG.
5. Envie HEIC.
6. Pela API, envie data URL com mais de 600.000 caracteres.
   **Resultado esperado:** `[codigo]` PNG aceito; SVG e data URL acima de 600.000 caracteres recusados (422 `invalid_avatar`). Para a imagem de 10 MB, o GIF animado e o HEIC, registre o comportamento de web e API (observar e registrar). O avatar anterior e preservado nas recusas.

### BRD-13 — Lista de espera com e-mail sujo

**Pre-condicao:** carreira `front-end` nao publicada.
**Passos:**

1. Informe o e-mail ` QA.Espera@Nortly.DEV` na lista de espera.
2. Confira o banco.
   **Resultado esperado:** `[codigo]` e-mail normalizado (`normalizeEmail`: trim e minusculas) antes de gravar.

### BRD-14 — Resposta no limite de 1.000 caracteres

**Pre-condicao:** Ana logada; um post aberto.
**Passos:**

1. Responda com 1.000 caracteres.
2. Responda com 1.001 caracteres.
   **Resultado esperado:** `[codigo]` passo 1 aceito (201). Passo 2 recusado (422 `invalid_reply`).

### BRD-15 — Nome com apostrofo e hifen

**Pre-condicao:** onboarding.
**Passos:**

1. Cadastre com o nome "D'Avila-Souza".
2. Abra o ranking, o perfil e um post.
   **Resultado esperado:** `[web]` o nome aparece igual ao digitado no cadastro, no ranking e nos posts, sem escape visivel (`&#39;`).

---

## 23. Fronteiras de tempo e fuso (TMP)

Todas as regras de dia usam `America/Sao_Paulo`. Controle o tempo gravando datas no banco (`task_attempts`, `study_activities.day` e `occurred_at`, `xp_events`, `subscriptions.started_at`, `ai_usages.occurred_at`), nunca mudando o relogio da maquina (o servidor pode estar em UTC).

### TMP-01 — Tarefa na virada do dia

**Pre-condicao:** Ana; acesso ao banco.
**Passos:**

1. Grave uma conclusao as 23:59:59 de SP (02:59:59 UTC do dia seguinte).
2. Grave outra as 00:00:00 de SP.
3. Confira `study_activities.day`.
   **Resultado esperado:** `[produto]` as 23:59:59 SP a atividade conta no dia anterior; as 00:00:00 SP, no dia novo.

### TMP-02 — Streak atravessando a meia-noite

**Pre-condicao:** Ana com tarefa no dia D e nada no dia D+1; terminal visivel.
**Passos:**

1. No dia D+1, aguarde o job das 21:30 (janela ate 21:40) sem estudar.
2. Aguarde mais um tick e confira `GET /notifications`.
   **Resultado esperado:** `[produto]` push "streak em risco" as 21:30 de D+1, uma unica vez, e no maximo 2 pushes no dia.

### TMP-03 — Virada da semana do ranking

**Pre-condicao:** Ana e concorrentes; acesso ao banco.
**Passos:**

1. Grave XP no domingo 23:59 SP e outro na segunda 00:00 SP.
2. Abra `/ranking` em "Esta semana" e "Semana passada".
   **Resultado esperado:** `[produto]` o XP de domingo 23:59 conta na semana atual (que termina); o de segunda 00:00 conta na nova. "Semana passada" mostra a anterior; "Esta semana" comeca vazia na segunda.

### TMP-04 — Cota gratis na virada do mes

**Pre-condicao:** Ana com cota de curriculo; acesso ao banco.
**Passos:**

1. Grave `ai_usages.occurred_at` em 31/10 as 23:30 SP.
2. Confira `GET /ai/usage` em novembro.
3. Grave um uso em 01/11 as 00:30 SP e confira de novo.
   **Resultado esperado:** `[produto]` novembro comeca com cota cheia (o uso de 31/10 nao conta). O uso de 01/11 00:30 SP conta em novembro.

### TMP-05 — Cota paga: periodo por dia de assinatura

**Pre-condicao:** assinatura com `subscriptions.started_at` no dia 31/01.
**Passos:**

1. Consulte `GET /plan` e `GET /ai/usage`.
2. Registre as datas de `renewsAt`.
   **Resultado esperado:** `[produto]` uso renova no dia da assinatura. `[codigo]` o periodo seguinte comeca em 28/02 (ou 29/02) e depois em 31/03 (`usagePeriod` com `addMonths`). Registre as datas de `renewsAt` vistas.

### TMP-06 — Renovacao e fim do periodo

**Pre-condicao:** duas contas pagas descartaveis; job rodando.
**Passos:**

1. Conta 1: `renews_at` no passado, ativa; rode o job uma vez.
2. Conta 2: `cancel_at_period_end` com `renews_at` no passado; rode o job uma vez.
   **Resultado esperado:** `[produto]` plano pago cancela quando quiser e mantem acesso ate o fim do periodo. Conta 1: cobra um mes e avanca `renews_at`. Conta 2: `ended_at` preenchido e volta ao gratis.

### TMP-07 — Timer atravessando a meia-noite

**Pre-condicao:** Ana; timer de 15 min.
**Passos:**

1. Comece o timer as 23:50 SP e termine as 00:05 SP (ou envie `POST /timer/complete` com a hora ajustada no banco).
2. Confira `study_activities.day`.
   **Resultado esperado:** `[produto]` o produto nao define a regra. Registre se o dia contado e o do termino (observar e registrar).

### TMP-08 — Sala "hoje a noite" na virada

**Pre-condicao:** Ana; relogio proximo da meia-noite.
**Passos:**

1. Crie as 23:50 uma sala agendada para "hoje a noite".
2. Depois da meia-noite, use os filtros "Hoje a noite" e "Amanha".
   **Resultado esperado:** `[web]` a sala aparece no filtro coerente com o dia dela depois da virada. Registre em qual filtro ela cai (observar e registrar).

### TMP-09 — Janela de sala ao vivo e aviso de inicio

**Pre-condicao:** salas ajustadas no banco (`rooms.starts_at`).
**Passos:**

1. Sala ao vivo com `starts_at` 119 min atras; depois 121 min atras.
2. Sala agendada para daqui a 14 min com lembrete pedido; aguarde o job.
   **Resultado esperado:** `[codigo]` 119 min: ainda listada; 121 min: encerrada (`roomLiveMinutes` 120). Sala em 14 min: o aviso "comeca em 15 min" ja disparou (`roomStartingLeadMinutes` 15 e catch-up de 10 min dos jobs).

### TMP-10 — Recorde de streak com mes

**Pre-condicao:** Ana (recorde 12).
**Passos:**

1. Abra `/progresso` e compare com o design ("Recorde 12 dias em setembro").
   **Resultado esperado:** `[design]` o design mostra o mes do recorde. A API devolve so `record`; registre o que a tela mostra (observar e registrar).

### TMP-11 — Sem horario de verao

**Pre-condicao:** acesso ao banco; datas em novembro e em fevereiro.
**Passos:**

1. Grave atividades em horarios proximos a meia-noite SP em datas de verao e de inverno.
2. Confira `study_activities.day`.
   **Resultado esperado:** `[codigo]` o Brasil nao tem mais horario de verao: o dia de SP e UTC-3 o ano todo, sem deslocamento extra.

### TMP-12 — Prazos de mentoria em dias corridos

**Pre-condicao:** pedido recusado em uma sexta-feira (ajuste `mentorships.decided_at`).
**Passos:**

1. Consulte `GET /mentorship` e a tela de mentoria.
   **Resultado esperado:** `[produto]` "novo pedido apos 7 dias" conta dias corridos (`retryAvailableAt`). "Revisao em ate 5 dias uteis" e prazo informativo; so a UI mostra (nenhuma regra da API).

### TMP-13 — Expurgo da conta

**Pre-condicao:** duas contas fechadas; terminal visivel.
**Passos:**

1. Conta 1: `users.closed_at` 29 dias atras. Conta 2: 31 dias atras.
2. Aguarde o job das 03:15 (ou ajuste o cron do ambiente).
   **Resultado esperado:** `[produto]` exclusao apaga em ate 30 dias. Conta 1 permanece; conta 2 e apagada.

---

## 24. Exploratorios e fluxos fora de ordem (EXP)

Cada caso descreve so a situacao e o que observar. Regra geral do esperado, `[produto]`: nada quebra, nada duplica, nada vaza. Tela quebrada, erro cru, dado duplicado ou dado de outra pessoa sao bug.

### EXP-01 — Duplo clique em acoes

**Pre-condicao:** Ana logada; plano gratis.
**Passos:**

1. De duplo clique rapido em "Verificar", "Publicar", "Assinar o plano pago", "Entrar na sala" e "Curtir".
2. Confira feed, `GET /plan`, presencas e contadores.
   **Resultado esperado:** `[produto]` uma unica acao em cada botao: sem post duplicado, sem cobranca dupla, sem dois registros de presenca. Curtir nao vira curtir e descurtir.

### EXP-02 — Duas abas e XP

**Pre-condicao:** Ana logada em duas abas.
**Passos:**

1. Na aba 1, conclua uma tarefa.
2. Na aba 2, volte o foco e navegue, sem recarregar.
   **Resultado esperado:** `[produto]` a trilha e o XP atualizam na aba 2 ao voltar o foco ou navegar, sem precisar de reload.

### EXP-03 — Mesma sala em duas abas

**Pre-condicao:** Ana logada em duas abas; Sala Cloud ao vivo.
**Passos:**

1. Entre na Sala Cloud nas duas abas.
2. Saia na aba 1 e observe a aba 2.
   **Resultado esperado:** `[produto]` uma unica presenca. Registre o que a aba 2 mostra depois da saida (observar e registrar); sem erro cru.

### EXP-04 — Criador cancela com gente dentro

**Pre-condicao:** Ana criou uma sala ao vivo; Bia dentro.
**Passos:**

1. Ana cancela a sala.
2. Observe a tela da Bia.
   **Resultado esperado:** `[produto]` a Bia ve estado "encerrada" ou "cancelada" sem erro cru.

### EXP-05 — Bloquear quem esta na sala

**Pre-condicao:** Ana e Bia na mesma sala.
**Passos:**

1. Ana bloqueia a Bia pela lista de participantes.
2. Confira a lista de participantes.
3. Ana desbloqueia a Bia e confira de novo.
   **Resultado esperado:** `[produto]` registre se a Bia some da lista apos o bloqueio e se volta apos desbloquear (observar e registrar). `[codigo]` participantes bloqueados sao omitidos (SAL-24).

### EXP-06 — Denuncia e bloqueio invalidos

**Pre-condicao:** Ana logada.
**Passos:**

1. Denuncie o proprio post.
2. Denuncie duas vezes o mesmo post.
3. Tente bloquear a si mesma pela API.
   **Resultado esperado:** `[codigo]` passo 3: 422 `invalid_block`. Passos 1 e 2: sem erro cru e sem efeito duplicado (denuncia idempotente, MOD-04). `[produto]` registre o que a UI mostra no passo 1.

### EXP-07 — Tarefa bloqueada pela URL

**Pre-condicao:** Ana; id de uma tarefa `locked`.
**Passos:**

1. Abra `/tarefas/<id>` da tarefa bloqueada.
2. Force `POST /tasks/<id>/complete` com respostas certas.
   **Resultado esperado:** `[produto]` a tela mostra tarefa bloqueada, sem quiz. O `complete` nao gera XP (nada de XP sem aprovacao).

### EXP-08 — Tarefa de outra carreira pela URL

**Pre-condicao:** Ana (back-end); id de tarefa de `cloud`.
**Passos:**

1. Abra `/tarefas/<id>`.
   **Resultado esperado:** `[produto]` 404 ou tela bloqueada, nunca a tarefa completa.

### EXP-09 — Completar a mesma tarefa duas vezes

**Pre-condicao:** Ana; tarefa `current`.
**Passos:**

1. Complete a tarefa com 3 acertos.
2. Complete de novo (outra aba ou "refazer").
   **Resultado esperado:** `[produto]` XP uma vez so; `xp.total` e historico sobem uma unica vez.

### EXP-10 — Entrevista iniciada e abandonada

**Pre-condicao:** Ana com cota de entrevista livre.
**Passos:**

1. Inicie uma entrevista e feche a aba.
2. Inicie outra.
3. Consulte `GET /ai/usage`.
4. Force uma falha no `complete` e use `discard`.
   **Resultado esperado:** `[produto]` a cota e consumida uma vez so, so na conclusao. Registre se o `start` ja conta (observar `GET /ai/usage`). `discard` limpa a entrevista pendente sem consumir uso.

### EXP-11 — Assinar, cancelar e reativar no mesmo dia

**Pre-condicao:** Ana gratis.
**Passos:**

1. Assine (cartao 4242), cancele e reative no mesmo dia.
2. Consulte `GET /plan` e `GET /ai/usage` a cada passo.
   **Resultado esperado:** `[produto]` `GET /plan` coerente com cada acao e a cota de 10 preservada (`used` nao zera).

### EXP-12 — Assinar com a cota gratis ja usada

**Pre-condicao:** Ana com cota gratis de curriculo usada no mes.
**Passos:**

1. Assine o plano pago.
2. Consulte `GET /ai/usage`.
   **Resultado esperado:** `[produto]` uso renova no dia da assinatura: 10 disponiveis imediatamente (PLN-08).

### EXP-13 — Voltar e avancar do navegador

**Pre-condicao:** Ana logada; onboarding (conta nova) e quiz de tarefa.
**Passos:**

1. No onboarding, use voltar e avancar do navegador entre os passos.
2. Em um quiz de tarefa, repita.
   **Resultado esperado:** `[produto]` nada quebra: sem tela em branco, sem resposta perdida sem aviso, sem passo duplicado.

### EXP-14 — Recarregar no meio do quiz

**Pre-condicao:** Ana; tarefa aberta na 2a pergunta.
**Passos:**

1. Recarregue a pagina.
   **Resultado esperado:** `[web]` o estado do quiz esta so em memoria: a tela volta a leitura. Registre o comportamento (observar e registrar).

### EXP-15 — Recarregar no meio do timer

**Pre-condicao:** Ana em `/timer`.
**Passos:**

1. Deixe o timer correr ate 10 min e recarregue a pagina.
   **Resultado esperado:** `[produto]` tempo guardado. `[divergencia B]` hoje o timer volta a 15:00 (item 10; ver Divergencias produto x codigo).

### EXP-16 — Microfone negado e permissao concedida depois

**Pre-condicao:** Ana na entrevista; permissao de microfone negada no navegador.
**Passos:**

1. Inicie a entrevista e veja o estado `denied`.
2. Conceda a permissao no navegador.
3. Toque em "tentar de novo".
   **Resultado esperado:** `[web]` "tentar de novo" funciona sem recarregar a pagina; a sessao inicia e o microfone e liberado ao sair ou concluir.

### EXP-17 — Rede lenta no upload do curriculo

**Pre-condicao:** Carla; DevTools em "Slow 3G".
**Passos:**

1. Envie o PDF de curriculo e tente enviar de novo durante o envio.
   **Resultado esperado:** `[produto]` estado "processando", sem duplo envio e sem consumir o uso duas vezes.

### EXP-18 — Conta excluida tenta entrar

**Pre-condicao:** conta descartavel excluida (CTA-03).
**Passos:**

1. `POST /auth/login` com o e-mail e a senha antigos.
2. `POST /auth/oauth/google` com a mesma dica de e-mail.
   **Resultado esperado:** `[codigo]` login recusado (401 `invalid_credentials`). OAuth cria uma conta nova, sem onboarding (comportamento documentado, CTA-07).

### EXP-19 — Mentor recusado tenta de novo

**Pre-condicao:** Bia recusada pelo admin; acesso ao banco.
**Passos:**

1. No dia 6 (`mentorships.decided_at` 6 dias atras), peca de novo.
2. No dia 8 (8 dias atras), peca de novo.
   **Resultado esperado:** `[produto]` recusa permite novo pedido apos 7 dias. Dia 6: recusado, com a data de `retryAvailableAt`. Dia 8: aceito (201 `pending`).

### EXP-20 — Admin e usuario comum cruzados

**Pre-condicao:** admin (sem onboarding) e Ana logadas em navegadores distintos.
**Passos:**

1. Como admin, abra `/`.
2. Como Ana, chame `GET /admin/reviews` e procure menu de admin no web.
   **Resultado esperado:** `[codigo]` admin em rota de usuario comum recebe 409 `onboarding_required`; `[web]` o web deve mandar ao onboarding, nao a uma tela quebrada. Ana recebe 403 e o web nao mostra menu de admin.

### EXP-21 — Trilha concluida com trilha inacabada

**Pre-condicao:** Ana (trilha incompleta).
**Passos:**

1. Abra `/trilha/concluida`.
   **Resultado esperado:** `[produto]` 404 ou volta a trilha. Hoje o web mostra "Sem conexao" (a API responde 409 `trail_not_completed`, TRL-19); registre como pendencia com evidencia.

---

## 25. Admin — Marco 1 (ADM)

Roteiro curto do Marco 1 do Admin (`nortly-web/admin`, http://127.0.0.1:5181): entrada com Google, segundo fator, decisao de candidatura de mentor, auditoria e revogacao. Decisoes de produto em `docs/adr/0005-admin-session-and-audit.md`.

**Preparo:**

1. No `.env`: `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` de um cliente OAuth do Google com `http://127.0.0.1:5181/api/admin/auth/google/callback` como redirect autorizado; os `ADMIN_*` do `.env.example`.
2. `npm run db:seed` (apaga a equipe) e `npm run admin:bootstrap -- --email <seu e-mail Google> --name "Fundadora"`.
3. Para o Revisor, insira um segundo integrante com outro e-mail Google: `insert into staff_members (id, email, name, role, status, created_at) values ('01revisorqa00000000000000', '<e-mail>', 'Revisor', 'reviewer', 'active', now());` (e-mail em minusculas).
4. Suba o Admin com a API local (proxy `/api` → `http://127.0.0.1:3333`). Chamadas diretas usam `$M` = `http://127.0.0.1:5181/api`, porque o cookie `nortly_admin_session` tem `Path=/api/admin`. Mutacoes diretas precisam de `Origin: http://127.0.0.1:5181`, `x-admin-csrf` (campo `session.csrfToken` de `GET $M/admin/auth/session`) e, na decisao e no desfazer, `Idempotency-Key`.
5. Um aluno com candidatura pendente: como Bia, `POST $A/mentorship/application` (ver MTR-03).

### ADM-01 — Entrada com Google e matricula do segundo fator

**Pre-condicao:** Fundadora criada pelo bootstrap, sem TOTP.
**Passos:**

1. Em `/entrar` do Admin, entre com o Google da Fundadora.
2. Leia o QR (ou a `otpauthUri`) num autenticador e confirme o codigo.
3. Guarde os codigos de recuperacao exibidos.
   **Resultado esperado:** `[codigo]` o callback grava `nortly_admin_session` (HttpOnly, SameSite=Strict, Path=`/api/admin`) e manda para `/entrar/segundo-fator`; `GET /admin/auth/session` mostra `stage: 'mfa_pending'`, `role: null`, `capabilities: []`. A confirmacao troca o token do cookie, a sessao vira `active` e os codigos aparecem uma unica vez. Auditoria: `staff.signed_in`, `staff.mfa_enrolled`.

### ADM-02 — Conta Google sem vinculo

**Pre-condicao:** uma conta Google que nao esta em `staff_members`.
**Passos:**

1. Entre com essa conta.
   **Resultado esperado:** `[codigo]` volta para `/entrar?erro=acesso_negado`, sem cookie de sessao e sem revelar se o e-mail existe.

### ADM-03 — Desafio do segundo fator e bloqueio

**Pre-condicao:** Fundadora com TOTP; deslogada.
**Passos:**

1. Entre com o Google e informe um codigo errado 4 vezes; depois o codigo certo.
2. Saia, entre de novo e erre 5 vezes.
   **Resultado esperado:** `[codigo]` cada erro da 422 `mfa_invalid_code`; o codigo certo ativa a sessao (`staff.mfa_verified`). Na quinta falha a sessao e revogada: 401 `admin_session_expired` e o painel volta para a entrada. Reusar um codigo ja aceito no mesmo passo de 30 s falha.

### ADM-04 — Recuperacao por codigo

**Pre-condicao:** Fundadora com TOTP e codigos de ADM-01.
**Passos:**

1. Entre com o Google e use um codigo de recuperacao no lugar do TOTP.
2. Repita com o mesmo codigo em outra entrada.
   **Resultado esperado:** `[codigo]` a primeira entrada ativa a sessao (`staff.mfa_recovered`); o codigo usado nao vale de novo (422).

### ADM-05 — MFA recente para acao critica

**Pre-condicao:** sessao ativa ha mais de 10 min desde o ultimo codigo (ou `update staff_sessions set mfa_verified_at = now() - interval '11 minutes'`).
**Passos:**

1. Regere os codigos de recuperacao (`POST /admin/auth/recovery-codes`).
2. Informe o TOTP no dialogo de confirmacao e repita.
   **Resultado esperado:** `[codigo]` primeiro 403 `recent_mfa_required`; depois de `POST /admin/auth/step-up` com o codigo, a acao passa e devolve codigos novos (`staff.mfa_stepped_up`, `staff.recovery_codes_regenerated`).

### ADM-06 — Decidir candidatura de mentor

**Pre-condicao:** Bia `pending`; Revisor com sessao ativa.
**Passos:**

1. Em Mentores, abra a Bia (`GET /admin/mentorships/<id>`), marque LinkedIn confere e cargo confirmado e verifique.
2. Como Bia, `GET $A/mentorship` e `GET $A/notifications`.
   **Resultado esperado:** `[codigo]` 200 com o detalhe atualizado (`status: 'verified'`, `version` + 1, decisao no historico e `undo` com prazo de 10 min). A Bia ve `verified` e uma notificacao `mentorship`. Recusar exige motivo de 8 a 500 caracteres (422 `invalid_body` sem ele); verificar sem LinkedIn ou cargo marcados tambem da 422. Repetir a mesma requisicao com a mesma `Idempotency-Key` devolve a mesma resposta; payload diferente com a mesma chave da 409 `idempotency_conflict`.

### ADM-07 — Conflito de versao

**Pre-condicao:** outra candidatura pendente; Fundadora e Revisor com o detalhe aberto em navegadores diferentes.
**Passos:**

1. O Revisor verifica.
2. A Fundadora, sem recarregar, recusa com motivo.
   **Resultado esperado:** `[codigo]` a segunda decisao da 409 `stale_version` com `details { currentVersion, status }`; o painel mostra o estado atual e preserva o motivo digitado. Decidir candidatura ja decidida (com a versao atual) da 409 `not_pending`.

### ADM-08 — Desfazer em ate 10 min

**Pre-condicao:** decisao de ADM-06 com menos de 10 min.
**Passos:**

1. Desfaca a decisao (`POST /admin/mentorships/<id>/decision/undo` com `decisionId` e `version`).
2. Numa decisao com mais de 10 min (`update mentorship_decisions set decided_at = now() - interval '11 minutes'` na decisao), tente de novo.
   **Resultado esperado:** `[codigo]` o desfazer volta a candidatura para `pending` com uma decisao `undo` ligada a original (`mentorship.decision_undone`). Fora da janela: 409 `undo_expired`; com a versao ja mudada por outra decisao: 409 `undo_not_applicable` ou `stale_version`.

### ADM-09 — Registro de auditoria

**Pre-condicao:** ADM-01 a ADM-08 executados.
**Passos:**

1. Como Fundadora, abra Registro (`GET /admin/audit`) e filtre por `action=mentorship.decided` e pelo id da Bia; pagine com `limit=2`.
2. Como Revisor, tente o mesmo.
   **Resultado esperado:** `[codigo]` eventos do mais recente para o mais antigo, com ator (nome e papel), alvo, motivo e estado antes e depois, sem token nem segredo; `nextCursor` leva a pagina seguinte e cursor invalido da 422 `invalid_query`. O Revisor recebe 403 `forbidden` e nao ve o item de navegacao.

### ADM-10 — Revogacao vale na chamada seguinte

**Pre-condicao:** Revisor com sessao ativa.
**Passos:**

1. `update staff_members set status = 'revoked', revoked_at = now() where email = '<e-mail do Revisor>';`
2. No painel do Revisor, faca qualquer acao ou recarregue.
   **Resultado esperado:** `[codigo]` 401 `admin_session_expired` na chamada seguinte e volta para a entrada; nova entrada com o Google e recusada (`erro=acesso_negado`).

### ADM-11 — Expiracao por inatividade e regras de escrita

**Pre-condicao:** Fundadora com sessao ativa.
**Passos:**

1. `update staff_sessions set last_activity_at = now() - interval '31 minutes'` na sessao dela e recarregue.
2. Numa sessao nova, faca uma mutacao direta sem `x-admin-csrf` e depois com `Origin: http://evil.test`.
3. Como Ana (`ana.jar`) e como `admin.jar`, chame `GET $A/admin/reviews`.
   **Resultado esperado:** `[codigo]` 1: 401 `admin_session_expired` (o mesmo vale para 8 h desde a entrada). 2: 403 `csrf_invalid` e 403 `origin_not_allowed`. 3: 401 nos dois casos: sessao de aluno, inclusive `role=admin`, nao entra no Admin.

### ADM-12 — Logout do Admin nao afeta o aluno

**Pre-condicao:** no mesmo navegador, Ana logada no web do aluno (5180) e a Fundadora no Admin (5181).
**Passos:**

1. Saia do Admin.
2. Recarregue o web do aluno e chame `GET $W/auth/me`.
   **Resultado esperado:** `[codigo]` `POST /admin/auth/logout` responde 200 `{ ok: true }`, revoga a sessao e limpa so `nortly_admin_session`; a Ana continua logada (`nortly_access` e `nortly_refresh` intactos). Repetir o logout continua 200.

## Jornadas ponta a ponta

Cada jornada comeca de um seed limpo (`npm run db:seed`) e encadeia telas. Marque cada checkpoint ao concluir.

### E2E-A — Cadastro novo por e-mail ate a primeira tarefa

**Pre-condicao:** seed limpo; navegador sem sessao; e-mail `jornada.a@nortly.dev` e telefone `(11) 97777-0001` livres.
**Passos:**

1. Abra `/onboarding` e leia as carreiras: `back-end`, `cloud` e `dados` disponiveis; `front-end` marcada como em breve. Toque em "Avise-me" em `front-end` (anonimo: 200, nada gravado).
2. Responda as 6 perguntas de descoberta e confira 2 a 3 sugestoes so de carreiras publicadas.
3. Escolha `back-end`, informe apelido "Jornada A", nivel "nunca estudei", ponto de partida, horario de lembrete 19:30 e telefone.
4. Em `/cadastro` use e-mail `jornada.a@nortly.dev` e senha `senha1234`. Teste antes uma senha de 7 caracteres (erro `invalid_account`) e o e-mail da Ana (`email_taken`).
5. Confirme que voce ja entra logada, que a primeira tarefa abre direto (o web pode ir para a Home `/`: observar e registrar, `[divergencia B]` item 17) e que o app mostra nivel 1, 0 XP, streak 0, ranking com posicao na lista.
6. Abra `/album`: so `welcome` desbloqueada. Abra `/comunidade` e `/ranking` sem erros.
7. Abra a primeira tarefa (`/tarefas/:id`), responda errado de proposito, use a checagem por pergunta (sem gravar) e conclua com 1 acerto: reprovada, `failedLastAttempt`.
8. Refaca com 3 acertos.
9. Confira a tela de resultado, `/progresso` e `/album`.
   **Resultado esperado:** `[produto]` no passo 8, `passed:true`, `xpEarned` = XP da tarefa (30 a 60), `streakCounted:true`, `streakDays:1`, sem bonus (nao e multiplo de 7), `nextTaskId` preenchido. `/progresso`: `xp.total` = XP da tarefa, historico com a tarefa, `activity[ultimo]` >= 1, `streak.countedToday:true`. `/album`: `welcome`, `first-day`, `first-task` e `first-try` desbloqueadas (e `with-mentor` se a tarefa tem mentor), todas com `isNew` ate abrir. Ranking: a conta aparece com o XP ganho. Home mostra a proxima tarefa como atual e as demais bloqueadas.

### E2E-B — Ana estuda hoje: streak 7, bonus de 100 e ranking

**Pre-condicao:** seed limpo; login como Ana; anote `ranking.me.position`, `xp.total` e `target.xpNeeded`.
**Passos:**

1. Na Home confira streak 6, aviso de "streak em risco" (`atRisk:true`) e a proxima tarefa.
2. Em `/timer`, rode o timer ate 15 min (ou envie `POST /timer/complete` com 900) e conclua. Observe `streakCounted:true`, `streakDays:7`, `bonusXp:100`.
3. Volte a Home: streak 7, recorde 12, sem aviso de risco.
4. Abra `/progresso`: `bonus.received:true`; historico com "Timer de estudo" (xp 0) e "Bonus de 7 dias" (+100).
5. Complete a proxima tarefa com 3 acertos: `streakCounted:false`, sem novo bonus, `xpEarned` = XP da tarefa.
6. Abra `/ranking`: posicao igual ou melhor, `me.xp` subiu pelo XP total (100 + tarefa), `target` atualizado.
7. Tente `POST /timer/complete` de novo com 900: `streakCounted:false`.
   **Resultado esperado:** `[produto]` XP total = anterior + 100 + XP da tarefa; streak 7 uma unica vez no dia; recorde permanece 12; a figurinha `fire-week` ja existia. Ranking coerente com o passo 6; nenhuma 5xx.

### E2E-C — Comunidade: post, resposta, curtida, bloqueio e desbloqueio

**Pre-condicao:** seed limpo; Ana em uma janela e Bia em janela anonima.
**Passos:**

1. Ana publica "Como estruturar um modulo NestJS?" com a tag `duvida`.
2. Bia abre o feed, ve o post, o curte e o responde "Separe controller, use-case e repositorio.".
3. Ana abre o centro de notificacoes: notificacao `community` "Bia respondeu sua conversa" e contagem de nao lidas +1; marque como lida.
4. Ana curte a resposta da Bia; Ana curte o proprio post de volta (toggle duas vezes e confira o contador).
5. Ana denuncia uma resposta de terceiro e confira que sumiu so para ela (Bia ainda ve).
6. Ana bloqueia a Bia pela pagina dela ou `POST /community/blocks`. Confira como Ana: posts e respostas da Bia sumiram do feed e do detalhe, `replyCount` diminui, a notificacao da Bia sumiu do centro e da contagem, `/pessoas/<Bia>` da 404, salas criadas/ocupadas pela Bia nao aparecem, e a Bia continua no ranking.
7. Como Bia: ainda ve tudo da Ana; responda de novo no post da Ana: 201, mas a Ana nao recebe notificacao.
8. Ana abre `GET /account`: Bia em `blocked[]`. Desbloqueia pela tela de conta (ou `DELETE /account/blocks/<id>`).
9. Ana recarrega: posts e respostas da Bia voltaram e a notificacao antiga reaparece.
   **Resultado esperado:** `[produto]` conforme cada passo; nenhum 5xx; contadores `replyCount`, `likes` e `unreadNotifications` sempre coerentes com o que a Ana enxerga em cada momento.

### E2E-D — Salas: entrar, estudar 15 min, criar e cancelar

**Pre-condicao:** seed recente (menos de 80 min); Ana sem estudo hoje; Bia disponivel.
**Passos:**

1. Ana abre a lista de salas: Cloud ao vivo, Dados cheia, Back-end agendada.
2. Tente entrar na Sala Dados (`room_full`) e na Sala Back-end (`room_not_started`); peca lembrete da Back-end e desfaca.
3. Entre na Sala Cloud: `session.joinedAt` preenchido; a Home mostra `studyRoom` com essa sala.
4. Imediatamente registre minutos: `streakCounted:false`.
5. Aguarde 15 min (ou, no banco, recue o horario de entrada da presenca para 16 min atras) e registre minutos: `streakCounted:true`, `streakDays:7`. Registre de novo: continua `true` sem duplicar.
6. Confira `/progresso` (`countedToday:true`, streak 7, um unico dia) e `/album` (`in-group`).
7. Crie a "Sala Jornada" para hoje, com horario 5 min atras e foco 25: nasce ao vivo, voce e o criador, com lembrete ligado. Entre nela (isso tira voce da Sala Cloud) e peca a Bia que entre.
8. Cancele a "Sala Jornada": todos saem, some da lista, o detalhe mostra `cancelled`, `join` da Bia responde 410 `room_cancelled`. Cancele de novo (200).
9. Como Bia, tente cancelar a Sala Cloud: 403 `not_creator`.
10. Saia: `leave` retorna 200 mesmo fora da sala.
    **Resultado esperado:** `[produto]` conforme cada passo; a presenca e unica por usuario; os minutos sao calculados no servidor; o dia conta uma vez.

### E2E-E — Mentoria completa: selo, trilha e decisoes do admin

**Pre-condicao:** seed limpo; Bia (usuario comum) e admin (`admin.jar` via `curl`).
**Passos:**

1. Bia: `GET /mentorship` mostra `none`; conecte o LinkedIn (`POST /mentorship/linkedin`).
2. Bia tenta `POST /mentorship/trail`: 403 `not_verified`.
3. Bia pede o selo em `/perfil/mentoria` (LinkedIn, cargo, motivo 10+ caracteres, consentimento): 201 `pending`. Repita: 409 `already_requested`.
4. Admin: `GET /admin/reviews` lista o pedido da Bia e a trilha do Rafael. Bia tentando a mesma rota: 403 `forbidden`.
5. Admin recusa o pedido da Bia (`refused`); Bia tenta pedir de novo: 409 `retry_too_soon`. No banco recue a recusa em 8 dias e peca de novo: 201 `pending`.
6. Admin aprova (`verified`). Repita: 409 `not_pending`. Bia: `GET /mentorship` mostra `verified` e `GET /community/mentors` (como Ana) lista a Bia. Esperado pelo produto: item na central de notificacoes da Bia. Comportamento atual: nenhuma notificacao e gerada para a Bia (`[divergencia B]` item 4).
7. Bia envia a trilha "API do zero" (`back-end`, 3 passos): 201 `review`. Reenviar: 409 `trail_in_review`.
8. Admin decide a trilha como `adjust`; Bia reenvia nova trilha (201); admin aprova (`approved`); decidir de novo: 409 `not_in_review`.
9. `GET /community/mentors`: `trailsPublished` da Bia = 1. Admin aprova tambem a trilha do Rafael: `trailsPublished` dele = 1.
   **Resultado esperado:** `[produto]` conforme cada passo, com os `code` citados.

### E2E-F — Plano e IA: cota gratis, assinatura, cancelamento, exclusao

**Pre-condicao:** seed limpo; Ana; PDF de curriculo "bom" (ver secao 14).
**Passos:**

1. `GET /ai/usage` da Ana: `free`, limite 1, curriculo `remaining:1`.
2. Envie o PDF em `/ia/curriculo`: 201 com score e sugestoes; `resume.used:1`.
3. Envie de novo: 403 `ai_limit_reached`; a tela exibe o convite ao plano.
4. Assine com cartao 4242 em `/plano/pagamento`: 201, `paid`, `renewsAt` +1 mes. `GET /ai/usage`: limite 10, `used:0`.
5. Envie o PDF mais 2 vezes: 201 nas duas; `used:2`, `remaining:8`.
6. Cancele: `status:'canceling'`, continua `paid`. Desfaca (`PATCH ... false`): `active`. Cancele de novo.
7. No banco, `renews_at` da Ana no passado: `GET /plans` mostra `free`/`none` imediatamente e a cota volta a contar os usos do mes corrente (curriculo esgotado).
8. Assine novamente (4242): cota zerada e limite 10. Tente assinar outra vez: 409 `already_subscribed`.
9. Inicie e conclua uma entrevista (5 respostas): `interview.used:1`; figurinha `interview` desbloqueada.
10. Limpe os resultados salvos (`DELETE /account/saved-results/resume` e `/interview`): a cota nao e devolvida.
11. Exclua a conta (`DELETE /account` com `EXCLUIR`): 200 `{ok:true, purgeWithinDays:30}`; assinatura encerrada; `GET /auth/me` com o cookie antigo: 401; login: 401 `invalid_credentials`.
    **Resultado esperado:** `[produto]` conforme cada passo; sequencia de planos gratis, pago, cancelando, ativo, gratis, pago e conta fechada sem 5xx.

### E2E-G — Primeiro dia de uma pessoa nova

**Pre-condicao:** seed limpo; navegador sem sessao e com `localStorage` limpo; e-mail `jornada.g@nortly.dev` e celular livres; uma carreira sem posts na comunidade (ou comunidade sem posts da carreira escolhida).
**Passos:**

1. Faca o onboarding ate o passo do lembrete. Ative o lembrete e negue a permissao de notificacao do navegador.
2. Toque em "continuar mesmo assim" e crie a conta (e-mail, senha de 8+ caracteres e celular).
3. Observe o destino depois do cadastro: a primeira tarefa deve abrir direto (`/tarefas/<primeira>`), com mini quiz.
4. Conclua a primeira tarefa com 2 ou 3 acertos.
5. Abra `/timer` e inicie o timer. Troque de aba por 1 minuto (aba oculta) e volte.
6. Abra a comunidade da carreira sem posts.
7. Abra `/album`.
   **Resultado esperado:** `[produto]` permissao negada nao trava o app e mostra aviso discreto; a primeira tarefa abre direto depois do cadastro (se o web for para `/`, registre `[divergencia B]`, item 17). No passo 4: XP fixo da tarefa (30 a 60), streak 1, sem bonus. No passo 5: voltar em ate 2 minutos retoma sozinho e o tempo contado e preservado. `[design]` passo 6: "Ninguem postou ainda por aqui" e "Escrever a primeira conversa". Passo 7: figurinhas `welcome`, `first-day`, `first-task` desbloqueadas (e `first-try` se 3/3), com "x de 13" na contagem (`[divergencia A]`, item 14). `[produto]` nada de XP ao abrir tarefa; o rascunho do onboarding foi apagado do `localStorage`.

### E2E-H — Sessao longa

**Pre-condicao:** seed limpo; Ana logada no web; DevTools na aba Network; API rodando com os jobs ligados.
**Passos:**

1. Deixe o app aberto na Home por 20 minutos, sem interagir (o access de 15 min expira nesse intervalo).
2. Navegue para `/ranking`.
3. Confira no Network o 401, o `POST /api/auth/refresh` 200 e a chamada original repetida.
4. Continue navegando por trilha, comunidade e perfil por alguns minutos.
5. Saia pelo botao de sair.
6. Volte (botao voltar do navegador) e tente navegar.
   **Resultado esperado:** `[web]` passo 2: a tela carrega normalmente, sem passar por `/entrar` (refresh silencioso, um unico `POST /api/auth/refresh` mesmo com varias chamadas ao mesmo tempo). Passo 4: nenhum 401 visivel ao usuario. `[codigo]` passo 5: `POST /auth/logout` 200 e cookies limpos; o web vai para `/entrar`. Passo 6: nenhuma tela com dados (`/sessao-expirada` ou `/entrar`). Nenhuma 5xx e nenhum `job_failed` no log da API no periodo.

---

## Divergencias produto x codigo

Fonte do esperado: o produto (regras v2, cobertura do MVP, arquitetura de telas e pranchas). Classes: A, decisao de produto registrada (o codigo segue a regra v2; o design antigo esta desatualizado; nao abrir bug, registrar se o app mostrar o texto antigo). B, pendencia documentada (o produto promete e o codigo ainda nao tem; registrar com evidencia, nao e bug de regra). C, viola regra do produto (abrir bug). Itens sem classe A, B ou C sao conformidade, detalhe ou observacao.

| N   | Divergencia                                       | Classe             | Esperado pelo produto                                                                                                             | Comportamento atual                                                                                                                                                                                              | O que o QA faz                                                                                                                        |
| --- | ------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Perfil publico ou privado por padrao              | A                  | Publico por padrao, "tudo comeca ligado" (regras v2 e textos do web)                                                              | `profile_privacy` nasce com tudo ligado; pranchas v0.3 dizem privado e "tudo comeca desligado"                                                                                                                   | Confirmar que onboarding, perfil, privacidade, ranking e shell dizem "publico". "Privado por padrao" na tela e copy antiga: registrar |
| 2   | Perfil de pessoa nao mentora e sempre privado     | C                  | `/pessoas/<id>` de pessoa comum com tudo ligado mostra carreira, nivel, streak e conquistas; item desligado esconde so ele        | `GetPersonUseCase` devolve `{visibility:'private', id, name}` para quem nao tem selo, ignorando as flags (so o primeiro nome)                                                                                    | Executar MEN-04 e abrir bug com a evidencia                                                                                           |
| 3   | Desconectar LinkedIn ou GitHub nao desliga a flag | C leve             | Depois de desconectar, o perfil do mentor nao mostra link e a tela de privacidade mostra o item indisponivel ou desligado         | A flag `showLinkedin` ou `showGithub` continua `true`                                                                                                                                                            | Executar PRF-14. Link antigo visivel e bug; nada visivel e aceitavel (registrar a flag como observacao)                               |
| 4   | Notificacao de decisao de mentoria                | B                  | Item na central de notificacoes quando o admin decide; recusa mostra o motivo                                                     | Sem notificacao; `GET /mentorship` e `GET /mentorship/trail` trazem decisao e motivo; a preferencia `mentors` nao e usada                                                                                        | Executar MTR-08 e NOT-12. Registrar a pendencia com evidencia                                                                         |
| 5   | Redefinir senha                                   | B                  | O link do e-mail abre uma tela que troca a senha                                                                                  | `POST /auth/password/forgot` cria o token e loga o e-mail com `APP_URL/redefinir-senha?token=...`; nao existe endpoint que consome o token nem a rota `/redefinir-senha` no web (cai em "Pagina nao encontrada") | Executar AUTH-22. Registrar a pendencia                                                                                               |
| 6   | Silencio de 8 s na entrevista                     | B                  | Silencio de 8 s pergunta se quer repetir                                                                                          | So o botao "Repetir" manual; o medidor do microfone e visual, sem deteccao de silencio                                                                                                                           | Executar IA-13 (passo de silencio): ficar 8 s calado e registrar. A cobertura do MVP ja marca a entrevista como pendencia             |
| 7   | Avaliacao da entrevista por duracao               | B                  | Nota e sugestoes sobre o conteudo das respostas                                                                                   | `DurationInterviewEvaluator` da nota so pela duracao (adapter falso)                                                                                                                                             | Executar IA-14. Registrar que respostas vazias de 60 s tem a mesma nota de respostas boas de 60 s                                     |
| 8   | Falha de analise de curriculo nao consome o uso   | Conforme           | PDF ilegivel nao consome o uso                                                                                                    | `AnalyzeResumeUseCase` chama `ensureAvailable` antes e `consume` so depois da analise OK                                                                                                                         | Executar IA-09. Falha aqui e bug (regra do produto)                                                                                   |
| 9   | Ordem de validacao do upload com cota esgotada    | Detalhe            | Com o limite usado, a tela mostra "limite usado" e nao deixa enviar                                                               | Forcando o envio, a API valida arquivo (413 ou 415) antes da cota (403)                                                                                                                                          | Executar IA-10. O codigo de erro e observacao (`[codigo]`), nao criterio de aprovacao                                                 |
| 10  | Timer: recarregar a pagina zera                   | B ou C (a decidir) | So conta tempo ativo; 2 min fora do app ou sem conexao nao zera nada; tempo guardado                                              | Aba oculta ate 2 min retoma; acima disso pausa; recarregar perde tudo e volta a 15:00                                                                                                                            | Executar XP-05 e EXP-15 e registrar. O produto decide se e B ou C                                                                     |
| 11  | Timer sem validacao no servidor                   | B (seguranca)      | So conta tempo ativo                                                                                                              | `POST /timer/complete` aceita qualquer `activeSeconds` do cliente                                                                                                                                                | Registrar como risco de fraude de streak (XP-06). Nao e bug visivel na UI                                                             |
| 12  | Salas: pausa de 5 min                             | B                  | Foco de 25 ou 50 min com pausa de 5                                                                                               | `focusMinutes` 25 ou 50; sem pausa nem ciclo seguinte; ao fim do foco a sala fica "encerrada" (`completed`)                                                                                                      | Executar SAL-13. A cobertura do MVP marca "Lotada, indisponivel e vazia" como parcial                                                 |
| 13  | Denuncias analisadas em ate 48 h                  | B (operacional)    | Alguem analisa a denuncia em ate 48 h                                                                                             | A UI promete o prazo; a API so grava em `reports`, sem fila nem tela de admin                                                                                                                                    | Registrar a promessa como pendencia de operacao. Denuncia de `member` nao esconde nada                                                |
| 14  | Album: 12 figurinhas no design, 13 no codigo      | A (confirmar)      | Tela mostra "x de 13" e o grupo Habito tem 4; confirmar com o produto se `welcome` e intencional                                  | `src/album/domain/stickers.ts` tem as 12 do design mais `welcome` (total 13)                                                                                                                                     | Executar ALB-01. "x de 12" na tela e copy antiga                                                                                      |
| 15  | Login com Apple                                   | A                  | Botoes Google e GitHub, sem Apple                                                                                                 | Pranchas mostram Google, Apple e e-mail; a regra v2 e Google, GitHub e e-mail                                                                                                                                    | Confirmar que nao ha botao Apple. Se houver, registrar                                                                                |
| 16  | Onboarding: conta no fim                          | A                  | Onboarding publico com rascunho; conta criada no ultimo passo com celular obrigatorio; `/cadastro` redireciona para `/onboarding` | Design antigo poe o login antes do onboarding                                                                                                                                                                    | Executar ONW-10 e ONW-11. Seguir o fluxo v2                                                                                           |
| 17  | Primeira tarefa abre direto apos o cadastro       | Verificar          | A primeira tarefa da trilha abre direto, com mini quiz (Onboarding, Primeira tarefa, Trilha)                                      | A verificar: o web pode ir para `/` em vez de `/tarefas/<primeira>`                                                                                                                                              | Executar ONB-08 e ONW-09. Se for para `/`, registrar como divergencia B                                                               |
| 18  | Bloqueio e ranking                                | Observacao         | O produto nao diz se o bloqueado some do ranking                                                                                  | O bloqueado continua no ranking de quem bloqueou                                                                                                                                                                 | Executar RNK-08 como observacao                                                                                                       |
| 19  | Reembolso em 7 dias                               | B                  | A tela de plano mostra "Reembolso em 7 dias. Peca pela loja ou pela conta na web", sem botao                                      | `refundDays` e so informativo, sem fluxo de reembolso                                                                                                                                                            | Executar PLN-01. Registrar                                                                                                            |
| 20  | Pix                                               | Observacao         | Pagamento na web por pagina segura                                                                                                | A API aceita `method: pix`; o web nao tem tela de Pix                                                                                                                                                            | Executar PLN-06 como observacao                                                                                                       |

## Observacoes aceitas (nao abrir bug)

Itens das limitacoes antigas que nao viraram divergencia. Se o resultado observado for exatamente o descrito, o caso passou.

1. Nao ha rate limit em login nem em "esqueci a senha": tentativas ilimitadas (GER-08).
2. Pix e aceito pela API, mas o web nao tem tela de Pix (divergencia 20).
3. Avatar: depois de trocar, a URL antiga para de funcionar, mas uma URL ja divulgada continua abrindo enquanto o objeto existir; com `showAvatar` desligado a API para de divulgar a URL, mas quem ja tem o link ainda abre. PUTs concorrentes de avatar nao tem trava e podem deixar um objeto orfao no MinIO.
4. Renovacao de assinatura apos uma parada longa dos jobs cobra um mes por tick ate alcancar a data atual.
5. Os jobs reais via cron (`croner`) nunca foram verificados em execucao; so os use-cases com `at` explicito sao testados. Observe os logs `job_finished` e `job_failed` e registre qualquer divergencia como observacao, nao como bug de regra.
6. `showStickers` nao tem efeito em nenhuma rota (nao ha exibicao de figurinhas de terceiros).
7. O bloqueio nao afeta o ranking: o bloqueado continua aparecendo no ranking de quem bloqueou (divergencia 18).
8. OAuth (Google/GitHub), e-mail, push, IA e LinkedIn/GitHub sao adapters falsos: OAuth devolve a Ana sem dica, e-mail e push so logam, a IA e heuristica deterministica e as conexoes geram link a partir do nome. O gateway de pagamento so recusa cartao final `0002`.
9. Lista de espera anonima nao grava nada (por decisao de arquitetura); so logado grava.
10. `/trilha/concluida` com a trilha inacabada mostra "Sem conexao" (a API responde 409 `trail_not_completed`). O esperado do produto e 404 ou volta a trilha (EXP-21); registrar a pendencia.
