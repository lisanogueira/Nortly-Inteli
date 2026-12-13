# ADR 0001: Arquitetura do backend

Data: 2026-10-21. Status: aceito.

## Contexto

O `nortly-web` roda hoje sobre MSW. O backend real precisa nascer com a mesma disciplina de camadas do `catalogo-os/api`, validada em produção, sem herdar o que é específico de lá (multi-tenant, Drizzle).

## Decisões

- **Monolito modular no padrão do catalogo-os.** NestJS + Fastify, CommonJS, um módulo por domínio com `controllers → use-cases → interfaces ← repositories`. As fronteiras são cobradas por `eslint-plugin-boundaries` e por `scripts/check-structure.ts`; `npm run check` é a definição de pronto.
- **Prisma no lugar do Drizzle** (decisão do dono). O client gerado fica em `src/database/generated` e só pode ser importado em `src/database/` e nos `repositories/`. Interfaces de repositório não expõem tipos do Prisma; use-cases recebem o client transacional (`Tx`) de `DatabaseService.transaction` e o repassam aos repositórios. Driver adapter `pg` (`@prisma/adapter-pg`); Prisma fixado em 7.10.1 porque o dist-tag `latest` do CLI aponta para um RC 8.
- **Schema único.** Sem tenant: um schema Postgres, ids ULID gerados pela aplicação.
- **Sessão por JWT em cookie httpOnly + refresh opaco com rotação.** Access de 15 min em `nortly_access`; refresh em `nortly_refresh` com detecção de reuso por família e janela de 30 s para abas paralelas. O path do cookie de refresh vem de `AUTH_REFRESH_COOKIE_PATH` porque, atrás do proxy do Vite, o navegador chama `/api/auth/refresh`.
- **Integrações simuladas atrás de interface.** OAuth (`OAuthProvider`), e-mail (`Mailer`) e plano (`PlanTierReader`) nascem como porta com adapter falso; trocar pelo real não mexe em use-case.
- **Fuso do produto: `America/Sao_Paulo`** para dia de streak, semana do ranking, mês da cota de IA e horários de sala e lembrete (aplicado a partir do Plano 2).

## Consequências

- Todo módulo novo segue a receita e passa pelo lint de camadas; desvio vira falha de `npm run check`.
- Trocar o ORM ou o driver afeta só `src/database/` e os `repositories/`.
- Prisma não oferece `SELECT ... FOR UPDATE` no client: a leitura do refresh token que precisa de lock usa `$queryRaw` dentro do repositório.
