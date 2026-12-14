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
- Project Lab (`/projeto`, menu "Dinâmica"): 6 desafios autorais de dinâmica em grupo, escolha de papel
  (facilitador, guardião do tempo, relator, questionador), roteiro de 30 minutos em 4 fases com cronômetro e o que a banca observa
  em cada fase, autoavaliação em 10 indicadores na rubrica do Eixo Projeto (colaboração 40, comunicação 30, pensamento crítico 30),
  foco do próximo treino e histórico. É autoavaliação, não nota oficial.
- Documentos e prazos (`/edital`): checklist por etapa (salvo no navegador) e a linha do tempo do edital 2027.
- Onboarding, landing (com roadmap das 4 fases) e textos revisados para o processo seletivo. As ferramentas de currículo e entrevista saíram da navegação.
- Tela de login e perfil com textos do vestibular.
- Tudo gratuito: a etapa de planos saiu do onboarding (agora são 10 passos) e não há mais telas de plano, pagamento ou limite pago.
- Figurinhas e tarefas só contam como concluídas com pelo menos dois terços do quiz certos. Figurinhas dadas por engano antes são retiradas.
- Leitura das tarefas: fórmulas renderizadas com KaTeX, títulos, fórmulas em destaque, listas e caixas de Exemplo, Atenção e Dica.
  As 12 tarefas de matemática do Eixo Prova ganharam leituras novas.
- Banco: migrações `writing_lab`, `generated_prompts`, `simulado` e `project_lab`.

## Rodar local

    cd api
    npm ci
    cp .env.example .env          # no Windows (PowerShell): Copy-Item .env.example .env
    docker compose up -d
    npx prisma migrate deploy
    npm run db:seed               # só na primeira vez: ele recria os dados de demonstração e apaga contas criadas no banco local
    npm run dev

    cd web
    npm ci
    npm run dev                   # http://127.0.0.1:5180, login ana@nortly.dev / nortly123

Depois da primeira vez, para atualizar o código rode `npm ci` (em api e em web), `npx prisma migrate deploy` e
`npm run db:content` (atualiza só os textos das tarefas, sem mexer em contas e progresso). Não rode `db:seed` nem `docker compose down -v`, que apagam as contas do banco local). O Vite escuta em 127.0.0.1:5180.

O `.env.example` já vem com um JWT_SECRET de desenvolvimento (ele precisa ter pelo menos 32 caracteres).
Em produção, gere outro, por exemplo com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## Produção (mesmo desenho do Nortly)

1. Crie um banco Postgres novo (não reaproveite o do nortly.com.br).
2. API: o mesmo Docker + Caddy do Nortly, com o domínio `api.virada.heloisanogueira.com` (ou o subdomínio que você escolher).
   No `.env`: `DATABASE_URL`, `JWT_SECRET` novo, a origem do web nas variáveis de CORS e cookies, e
   `npx prisma migrate deploy` + `npm run db:seed:catalog` (só o catálogo, sem os usuários de demo).
3. Revisão por IA: `RESUME_ANALYZER=bedrock` e `RESUME_MODEL_ID=<modelo Claude no Bedrock>`. Sem isso, o Writing Lab usa a revisão heurística (gratuita, mais simples).
4. Web: um app novo no Amplify apontando para a pasta `web`, com o domínio `virada.heloisanogueira.com` e a URL da API nas variáveis de ambiente.
5. DNS: dois registros no domínio heloisanogueira.com (web → Amplify, api → servidor).

O deploy automático (cada push na `main` sobe API e web na AWS) está em `deploy/AWS.md`.

## Estado dos testes

- API: 1.639 testes de unidade, lint, formatação e estrutura passando.
- Integração (`npm run test:int`, precisa do Docker): 663 de 663 passando. Os testes antigos do Nortly foram atualizados para as trilhas novas,
  e dois pontos do código que faziam consultas em paralelo dentro de transação (abrir tarefa e carregar revisão do catálogo) agora são sequenciais.
- Web: `npm run check` passa (tipos, lint, estrutura e build).

## Roadmap

- Fase 1, Fundamentos: banco de questões, classificação por assunto, simulador de quatro blocos e relatório de desempenho (disponível).
- Fase 2, Preparação integral: Writing Lab e documentos (disponíveis); Project Lab (disponível); Portfolio Builder (em breve).
- Fase 3, Inteligência: tutor, recomendações personalizadas e analytics de aprendizagem (em breve).
- Fase 4, Comunidade e escala: comunidade e mentoria (disponíveis); relatórios públicos e novos processos seletivos (em breve).
