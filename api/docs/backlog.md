# Backlog

Itens fora da entrega do backend (`docs/superpowers/specs/2026-10-21-nortly-api-design.md`), para depois.

## Status de GTM

Pronto para GTM em 2026-10-28, escopo: grupo pequeno, só web, sem cobrança. Ficam de fora, por decisão do dono: app mobile (`nortly-app`), pagamento real, e-mail real e LinkedIn. Em produção: análise de currículo com IA (`BedrockResumeAnalyzer`, `us.amazon.nova-pro-v1:0`), conexão com GitHub por usuário digitado, três carreiras publicadas, entrevista como "Em breve" (flag `interview` desligada no admin).

## Pendente depois do GTM

- [ ] Testes de integração vermelhos na `main`: cerca de 22 arquivos falham por causa do guard de warning do pg em `@prisma/adapter-pg` (`test/pg-warning-guard.ts`) e por `Career has no published trail` para a carreira `cloud` (interview, task, catalog publish e revision). Suspeita do commit de linhagem `5a39446`. Enquanto isso o `npm run check` não fecha verde. O teste novo `src/profile/profile-github.int.test.ts` nunca foi executado (Docker sem espaço).
- [ ] Log da API sem o `code` dos erros 4xx: respostas 409 e 422 aparecem só com o status, o que obrigou a diagnosticar o onboarding pelo navegador. Gravar `code` no log da requisição.
- [ ] Contas de produção sem matrícula em trilha ("Lisa" e "Contato Dev"): na primeira entrada caem no onboarding. A matrícula de "Gabriel Melo" em Cloud foi feita à mão no RDS, assim como a publicação da carreira `backend` (`careers.published`), sem registro de auditoria.
- [ ] Análise de currículo, qualidade: com o Nova Pro só 59% das citações do currículo ficam aterradas e as reescritas saem genéricas. A avaliação (`eval/resume`) teve 11 casos e os fatos inventados foram contados em 3. Pendentes: trava que descarta reescritas com números ou ferramentas que não estão no currículo, exigir 3 a 5 sugestões no schema (hoje `min(1)`), mais casos reais e reavaliar Qwen3, Mistral Large 3 e gpt-oss com a trava.
- [ ] Análise de currículo, limites por processo: o rate limit (3 por minuto) e a trava de análise simultânea (`409 analysis_in_progress`) são em memória, valem só com uma instância da API.
- [ ] Análise de currículo, menores da revisão: `us.<qualquer coisa>.` passa na regra de `RESUME_MODEL_ID`, nenhum teste fixa o JSON Schema gerado para a tool, a regex de `normalize` está duplicada em 3 lugares, e o `rewrite` não tem checagem determinística contra o currículo.
- [ ] Conexão com GitHub, melhorias: hoje o usuário é só digitado e verificado na API pública do GitHub, sem prova de que a conta é da pessoa (opção: vínculo por OAuth reaproveitando o login); a chamada segue redirecionamentos; duplo envio com Enter; o erro continua visível durante a edição; não há troca de usuário na tela (a API aceita); o limite de 60 consultas por hora por IP do GitHub é compartilhado entre todos; a regex do handle está duplicada na API (`ai-tools` e `profile`) e no web. Sem testes do formulário no web.
- [ ] Web sem testes automatizados (não há vitest): a tela de resultado do currículo e o formulário de GitHub só passaram por typecheck, lint e build.
- [ ] Álbum no web: a regra `interview.rule` ainda diz "Fazer uma entrevista", mesmo com a entrevista em breve.

## Web

- [ ] Verificação no navegador que o Plano 4 não cobriu: `/trilha/concluida` com trilha realmente concluída, mobile e tema escuro.

## API

- [ ] Observabilidade com OpenTelemetry (traces e métricas), como no catalogo-os.
- [ ] IP real do cliente no log: com o `trustProxy` ligado o `req.ip` está certo, mas o campo `remoteAddress` do log do `pino-http` sai do socket e mostra o IP do Caddy. O IP real só aparece em `req.headers.x-forwarded-for`. Gravar um campo próprio (`ip`) no log da requisição, a partir do `req.ip`.
- [ ] Tamanho do catálogo e da trilha: os tetos (12 etapas por carreira, 8 tarefas por etapa) valem na publicação e no seed de catálogo. Paginação e virtualização ficam fora enquanto o teto for 12 × 8; reabrir se o teto subir.
- [ ] Conteúdo real do catálogo: só a etapa `servidores-e-apis` do back-end tem texto de verdade; as outras etapas das três carreiras usam Lorem ipsum (`seed-lorem.ts`). O `db:seed:catalog` só insere o que falta (`skipDuplicates`) e não atualiza linhas existentes, então corrigir conteúdo já gravado exige um mecanismo de atualização. Recomendações de mentor só entram quando houver mentor verificado.
- [ ] CI/CD da API: GitHub Actions rodando `npm run check` a cada push na `main`, build da imagem e envio ao ECR com tag do commit, e deploy na EC2 por SSM (`aws ssm send-command`) com autenticação OIDC, sem chave fixa. Troca o `build` do `deploy/docker-compose.yml` por `image` do ECR, tira a deploy key e o repositório clonado da instância, e dá rollback por tag. Hoje o deploy é manual pelo `deploy/deploy.sh`.
- [ ] Moderação de denúncias: hoje elas só são registradas e escondem o alvo para quem denunciou; não há fila nem decisão.
- Troca de trilha entregue (`GET /trail/careers`, `POST /trail/switch`, `docs/adr/0006-catalog-lineage-and-trail-switch.md`): a pessoa troca de carreira por uma lista e retoma de onde parou ao voltar.
- Notificações de mentoria: decidido não usar a preferência `mentors`. As duas decisões notificam com `preference: null`, porque o aviso sobre a própria candidatura ou trilha é transacional. O web já esconde a preferência.
- [ ] Gateway de pagamento real com idempotência (as chaves `subscribe:` e `renew:` já são passadas) e webhook. Hoje `FakePaymentGateway` aprova qualquer cartão menos o final `0002`, então `POST|PATCH /subscription` ativa o plano pago sem cobrança. Decisão do dono: manter assim por enquanto.
- [ ] Renovação após parada maior que um período: cada tick do job de renovação cobra mais um mês até `renewsAt > agora`.
- [ ] Índice `[endedAt, renewsAt]` em `subscriptions` para `listDue`.
- [ ] Reembolso dentro de `refundDays`: hoje o prazo é só informativo.
- [ ] Pix: o contrato aceita `method: 'pix'`, mas o web não tem tela.
- [ ] Fila para os jobs se houver mais de uma instância (atrás da porta `JobScheduler`).
- [ ] CDN e URL assinada para avatar, no lugar da leitura anônima no prefixo `avatars/`.
- [ ] Redimensionamento de avatar no servidor: hoje o web recorta para 320x320 e a API só valida.
- [ ] IA real da entrevista: avaliação de áudio/transcrição atrás de INTERVIEW_EVALUATOR (fica "Em breve"; currículo já usa Bedrock via BedrockResumeAnalyzer).
- [ ] E-mail real: `LogMailer` só loga e não entrega (`delivers: false`); trocar o adapter atrás de `MAILER`. Em produção isso bloqueia a redefinição de senha e os convites de equipe (`503 mail_unavailable`).
- [ ] Push real: `LogPushSender` só loga; trocar o adapter atrás de `PUSH_SENDER`.
- [ ] Conexão real do LinkedIn: o GitHub já usa o adapter real (`GithubConnectionProvider`); o LinkedIn segue com o `FakeConnectionProvider`, indisponível em produção. Em produção `POST /profile/connections/linkedin` e `POST /mentorship/linkedin` respondem `503 connections_unavailable`. O dono decidiu deixar o LinkedIn de fora por enquanto.
- [ ] Enumeração de usuário em `POST /onboarding/register` (`409 email_taken`): risco aceito pelo dono, mantido de propósito; o limite de 10 cadastros por hora por IP é a única mitigação.
- [ ] Contador de falhas de login por e-mail (`LoginThrottle`) vive na memória do processo e zera ao reiniciar; com mais de uma instância da API passa a ser por instância. Mover para um store compartilhado se a API escalar.
- [ ] Verificar os jobs agendados rodando de verdade pelo `croner` (renovação, lembrete diário, streak em risco, sala começando); hoje só os use-cases são testados, com `at` explícito.
- [ ] Backfill de lineage para carreiras com mais de uma revisão publicada: rodar antes do deploy as checagens SQL Q2 e Q3 e corrigir `lineage_id` divergente.
- [ ] Rate limit de cadastro (10/h por IP) pode barrar usuários atrás de CGNAT; avaliar limite por IP mais folgado ou por outro sinal.
- [ ] Bloqueio unilateral mostra o perfil completo da pessoa ao alvo do bloqueio; confirmar o comportamento com o dono do produto.
