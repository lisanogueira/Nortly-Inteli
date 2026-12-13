# Nortly Vestibular: como subir

Este repositório é um fork do Nortly (api + web) com o conteúdo do vestibular do Inteli.
O Nortly original não foi alterado.

## O que mudou em relação ao Nortly

- Trilhas: Eixo Prova (6 etapas, 36 questões autorais no estilo da prova), Eixo Perfil, Eixo Projeto e Simulado adaptativo (lista de espera).
- Writing Lab (`/redacao`): 6 propostas autorais, editor com contagem de palavras e parágrafos,
  versões, revisão com trechos citados do texto (observações sem citação real são descartadas no servidor),
  evolução entre versões. A IA não reescreve o texto e não dá nota. O limite é de 10 revisões por dia.
- Gerador de enunciados no Writing Lab: cria enunciados inéditos na estrutura do Eixo Perfil
  (Bedrock quando configurado, modelos autorais como reserva) e bloqueia cópias das propostas oficiais. Até 5 por dia.
  Para criar enunciados novos no código, use o subagente `.claude/agents/gerador-enunciados.md` e a skill `.claude/skills/enunciados-inteli`.
- Simulado (`/simulado`): 4 blocos de 8/6/6/4 questões, descarte de 1 por bloco, penalidade sem descarte, trilha adaptativa,
  120 minutos, sem voltar bloco, relatório por assunto e correção comentada. Banco de 62 questões autorais nos 17 assuntos do Anexo II.
- Documentos e prazos (`/edital`): checklist por etapa (salvo no navegador) e a linha do tempo do edital 2027.
- Onboarding, landing (com roadmap das 4 fases) e textos revisados para o processo seletivo. As ferramentas de currículo e entrevista saíram da navegação.
- Banco: migrações `writing_lab`, `generated_prompts` e `simulado`.

## Rodar local

    cd api
    npm ci
    cp .env.example .env          # no Windows (PowerShell): Copy-Item .env.example .env
    docker compose up -d
    npx prisma migrate deploy
    npm run db:seed
    npm run dev

    cd web
    npm ci
    npm run dev                   # http://127.0.0.1:5180, login ana@nortly.dev / nortly123

O `.env.example` já vem com um JWT_SECRET de desenvolvimento (ele precisa ter pelo menos 32 caracteres).
Em produção, gere outro, por exemplo com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## Produção (mesmo desenho do Nortly)

1. Crie um banco Postgres novo (não reaproveite o do nortly.com.br).
2. API: o mesmo Docker + Caddy do Nortly, com o domínio `api.virada.heloisanogueira.com` (ou o subdomínio que você escolher).
   No `.env`: `DATABASE_URL`, `JWT_SECRET` novo, a origem do web nas variáveis de CORS e cookies, e
   `npx prisma migrate deploy` + `npm run db:seed:catalog` (só o catálogo, sem os usuários de demo).
3. Revisão por IA: `RESUME_ANALYZER=bedrock` e `RESUME_MODEL_ID=<modelo Claude no Bedrock>`. Sem isso, o Writing Lab usa a revisão heurística (gratuita, mais simples).
4. Web: um app novo no Amplify apontando para a pasta `web`, com o domínio `virada.heloisanogueira.com` e a URL da API nas variáveis de ambiente.
5. DNS: dois registros CNAME no domínio heloisanogueira.com (web → Amplify, api → servidor).

## Estado dos testes

- API: 1.631 testes de unidade, lint, formatação e estrutura passando.
- Web: `npm run check` passa (tipos, lint, estrutura e build).
- Integração (`npm run test:int`): parte falha. Cerca de 22 arquivos já falhavam na main do Nortly;
  os outros dependem dos ids e do tamanho das trilhas antigas (back-end, cloud, 4 a 6 tarefas por etapa) e precisam ser atualizados para o conteúdo novo.

## Roadmap

- Fase 1, Fundamentos: banco de questões, classificação por assunto, simulador de quatro blocos e relatório de desempenho (disponível).
- Fase 2, Preparação integral: Writing Lab e documentos (disponíveis); Portfolio Builder e Project Lab (em breve).
- Fase 3, Inteligência: tutor, recomendações personalizadas e analytics de aprendizagem (em breve).
- Fase 4, Comunidade e escala: comunidade e mentoria (disponíveis); relatórios públicos e novos processos seletivos (em breve).
