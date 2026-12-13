# ADR 0005: Sessão administrativa, capacidades e auditoria

Data: 2026-10-24. Status: aceito.

## Contexto

O painel administrativo (`nortly-web/admin`) passa a operar sobre esta API. A especificação e o plano de integração estão em `nortly-web/.specs/features/admin-integration/` (`spec.md`, `plan.md`, `contracts.md`). Hoje o único acesso administrativo é o papel `admin` no JWT do aluno, checado pelo `RolesGuard` sem consulta ao banco: uma mudança de papel só vale no próximo token, não há segundo fator, e as decisões não registram quem decidiu nem protegem contra decisões simultâneas.

## Decisões

- **Equipe separada dos alunos.** `staff_members` guarda os integrantes (papel `founder` ou `reviewer`, estado `active` ou `revoked`, `googleSubject`). `User.role = admin` continua no banco, mas deixa de dar acesso a qualquer rota administrativa. O enum `Role` não é removido.
- **Sessão opaca no banco, sem JWT nem refresh.** O cookie `nortly_admin_session` (`HttpOnly`, `SameSite=Strict`, `Path=ADMIN_COOKIE_PATH`) carrega um token aleatório; `staff_sessions` guarda o hash, o estágio (`mfa_pending` ou `active`), `lastActivityAt`, `absoluteExpiresAt` e `mfaVerifiedAt`. A sessão expira com 30 min sem atividade humana ou 8 h no total. Toda requisição administrativa consulta a sessão e o integrante, então revogação e mudança de papel valem na chamada seguinte. Não existe refresh: 401 leva o painel à tela de entrada.
- **Atividade humana declarada pelo cliente.** Só mutações e requisições com `x-admin-activity: 1` avançam `lastActivityAt` (no máximo uma gravação por minuto). Consultas automáticas não prolongam a sessão.
- **Proteção de escrita.** Mutações exigem `Origin` em `ADMIN_ORIGINS` e o header `x-admin-csrf` com o token devolvido por `GET /admin/auth/session`. `SameSite=Strict` pressupõe painel e API no mesmo site registrável.
- **Rotas marcadas com `@Staff(capability)`.** O decorator (`src/common`) grava a capacidade exigida. O `AuthGuard` do aluno passa direto nessas rotas; o `StaffGuard` global (módulo `staff`) valida sessão, estágio, origem, CSRF, capacidade e, quando pedido, MFA recente (10 min). A matriz de capacidades por papel fica em `staff/domain/capabilities.ts`. As três rotas administrativas antigas passam a usar `@Staff`.
- **Entrada com Google e TOTP obrigatório.** O fluxo OAuth reaproveita a autorização do `auth`, parametrizada por fluxo (redirect e nome do cookie de state). Conta sem vínculo ou convite é recusada sem revelar se existe. O TOTP é implementado no próprio código (RFC 6238, `node:crypto`); o segredo é cifrado com AES-256-GCM e `ADMIN_MFA_ENCRYPTION_KEY`; o último passo usado é guardado para impedir reuso; 5 falhas revogam a sessão. Confirmar o MFA rotaciona o token da sessão.
- **Primeiro Fundador por comando.** `src/database/seed-founder.ts` cria o Fundador de forma idempotente e auditada, e `--reset-mfa` é a recuperação excepcional. Nenhum endpoint promove integrante.
- **Auditoria imutável na mesma transação.** O módulo `audit` grava `audit_events` (ator, papel, ação, alvo, motivo, estado antes e depois, id da requisição) dentro da transação da mutação. A API não tem update nem delete de evento; a retenção de 365 dias será aplicada por uma rotina no Marco 4. Eventos nunca levam token, segredo, currículo, áudio ou evidência integral.
- **Idempotência e versão.** Mutações administrativas exigem `Idempotency-Key`; `IdempotencyLedger` trava a chave por integrante, devolve a resposta guardada para o mesmo payload e responde `409 idempotency_conflict` para payload diferente. Entidades decidíveis ganham `version`; a decisão é um update condicional e zero linhas afetadas dão `409 stale_version`.
- **Desfazer é compensação.** Decisões elegíveis podem ser desfeitas em 10 min por uma decisão de compensação ligada à original, só se a versão atual ainda for a que a decisão produziu.
- **E-mail por outbox.** Convites entram em `mail_outbox` na mesma transação e uma rotina os entrega. Em produção, o `LogMailer` não conta como entrega: a linha fica `failed` com `no_mail_provider`.
- **Grafo.** Módulos novos: `audit` (sem dependências) e `staff` → `auth`, `audit` (e `mail` quando os convites entrarem). `admin` → `mentorship`, `staff`, `audit`. `mentorship` → + `audit`, `notifications`. `jobs` → + `mail`, `audit`, `staff`.

## Consequências

- O cache de status de conta no `AuthGuard` previsto no backlog não pode valer para rotas `@Staff` nem, quando existirem, para sanções de conta, porque a revogação precisa ser imediata.
- Toda requisição administrativa faz uma consulta à sessão; o volume do painel é pequeno e isso é aceito.
- O painel e a API precisam estar no mesmo site registrável em produção; se não estiverem, o cookie vira `SameSite=None` e o token CSRF passa a ser a única defesa.
