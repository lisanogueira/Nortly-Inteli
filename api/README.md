# Nortly API

Backend do Nortly: NestJS + Fastify + Prisma sobre Postgres, monolito modular no padrão do catalogo-os.
Para subir: `docker compose up -d`, copie `.env.example` para `.env` (preencha `JWT_SECRET` com `openssl rand -hex 32`), rode `npm install`, `npm run db:migrate`, `npm run db:seed` e `npm run dev` (porta 3333).
Definição de pronto: `npm run check`. Guia completo em `CLAUDE.md`; desenho em `docs/superpowers/specs/`.

## Primeiro Fundador do Admin

Nenhuma rota HTTP cria ou promove membro da equipe. O primeiro Fundador nasce pela linha de comando, contra o banco do `DATABASE_URL`:

```bash
npm run admin:bootstrap -- --email fundadora@nortly.com.br --name "Fundadora"
node dist/database/seed-founder.js --email fundadora@nortly.com.br --name "Fundadora"
```

A primeira forma usa `tsx` e carrega o `.env`; a segunda roda o compilado, em produção. O comando é idempotente: se já existe um Fundador ativo com o e-mail, não muda nada; se o e-mail pertence a um Revisor ou a um membro revogado, falha sem alterar. A criação grava o evento `staff.bootstrapped` com ator nulo. Depois, o Fundador entra com o Google e cadastra o TOTP.

Para entrar com o Google localmente, preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no `.env` e cadastre `ADMIN_GOOGLE_REDIRECT_URI` (`http://127.0.0.1:5181/api/admin/auth/google/callback` no `.env.example`) como redirect autorizado no Google. O e-mail da conta Google precisa ser o do bootstrap. Em produção, gere `ADMIN_MFA_ENCRYPTION_KEY` com `openssl rand -hex 32` (sem ela a API não sobe) e inclua as origens do Admin no `CORS_ORIGIN`. O `npm run db:seed` apaga a equipe: rode o bootstrap de novo depois dele.

Se o único Fundador perder o autenticador e os códigos de recuperação, e não houver outro Fundador para o reset assistido:

```bash
npm run admin:bootstrap -- --email fundadora@nortly.com.br --reset-mfa
```

O reset apaga o fator e os códigos de recuperação, revoga todas as sessões do membro e grava `staff.mfa_reset_by_operator` com ator nulo. No próximo login o membro cadastra um TOTP novo.
