# Nortly Vestibular: como subir

Este repositório é um fork do Nortly (api + web) com o conteúdo do vestibular do Inteli.
O Nortly original não foi alterado.

## O que mudou em relação ao Nortly

- Trilhas: Eixo Prova (6 etapas, 36 questões autorais no estilo da prova), Eixo Perfil, Eixo Projeto e Simulado adaptativo (lista de espera).
- Writing Lab (`/redacao`): 6 propostas autorais, editor com contagem de palavras e parágrafos,
  versões, revisão com trechos citados do texto (observações sem citação real são descartadas no servidor),
  evolução entre versões. A IA não reescreve o texto e não dá nota. O limite é de 10 revisões por dia.
- Documentos e prazos (`/edital`): checklist por etapa (salvo no navegador) e a linha do tempo do edital 2027.
- Banco: nova migração `20261213053630_writing_lab` (tabelas Essay e EssayVersion).

## Rodar local

    cd api && cp .env.example .env && docker compose up -d && npx prisma migrate deploy && npm run db:seed && npm run dev
    cd web && npm ci && npm run dev    # http://127.0.0.1:5180, login ana@nortly.dev / nortly123

## Produção (mesmo desenho do Nortly)

1. Crie um banco Postgres novo (não reaproveite o do nortly.com.br).
2. API: o mesmo Docker + Caddy do Nortly, com o domínio `api.virada.heloisanogueira.com` (ou o subdomínio que você escolher).
   No `.env`: `DATABASE_URL`, `JWT_SECRET` novo, a origem do web nas variáveis de CORS e cookies, e
   `npx prisma migrate deploy` + `npm run db:seed:catalog` (só o catálogo, sem os usuários de demo).
3. Revisão por IA: `RESUME_ANALYZER=bedrock` e `RESUME_MODEL_ID=<modelo Claude no Bedrock>`. Sem isso, o Writing Lab usa a revisão heurística (gratuita, mais simples).
4. Web: um app novo no Amplify apontando para a pasta `web`, com o domínio `virada.heloisanogueira.com` e a URL da API nas variáveis de ambiente.
5. DNS: dois registros CNAME no domínio heloisanogueira.com (web → Amplify, api → servidor).

## Estado dos testes

- API: `npm run check` passa (1.609 testes de unidade, lint, formatação e estrutura).
- Web: `npm run check` passa (tipos, lint, estrutura e build).
- Integração (`npm run test:int`): parte falha. Cerca de 22 arquivos já falhavam na main do Nortly;
  os outros dependem dos ids e do tamanho das trilhas antigas (back-end, cloud, 4 a 6 tarefas por etapa) e precisam ser atualizados para o conteúdo novo.
