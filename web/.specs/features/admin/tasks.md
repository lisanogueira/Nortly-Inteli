# Nortly Admin — execução do preview

Data: 24/10/2026. Escopo executado: Marco A de [PLAN](plan.md). Os pacotes B01–B10 de integração real permanecem pendentes.

## Entregáveis

- [x] T01 — Extração das 14 pranchas, assets, licenças e inventário com hash da fonte em `design-source/admin`.
- [x] T02 — Entrypoint, router, TypeScript e build próprios em `admin`; saída `dist-admin`.
- [x] T03 — Componentes compartilhados e tokens extraídos sem duplicar o tema do Nortly.
- [x] T04 — Lint e verificação estrutural do Admin; scripts de desenvolvimento e build.
- [x] T05 — Sessão e papéis simulados com MSW; cenários de preview.
- [x] T06 — Shell próprio, navegação por papel e menu mobile acessível.
- [x] T07 — Entrada e desafio de segundo fator simulados.
- [x] T08 — Catálogo dos estados gerais e tratamento de falhas.
- [x] T09 — Visão geral, filas atualizadas e atividade autorizada.
- [x] T10 — Lista e filtros de mentores.
- [x] T11 — Pedido, checklist, confirmação, decisão e desfazer.
- [x] T12 — Lista e filtros de trilhas.
- [x] T13 — Editor, rascunho, prévia e validação de publicação.
- [x] T14 — Revisão, ajustes, recusa, publicação/despublicação e desfazer simulados.
- [x] T15 — Lista e filtros de denúncias.
- [x] T16 — Decisão de denúncia, motivo, conflito e compensação.
- [x] T17 — Busca e filtros de usuários com projeção mínima de perfis privados.
- [x] T18 — Conta e ações simuladas restritas a Fundador.
- [x] T19 — Parcerias, flags e avisos com formulários e confirmação.
- [x] T20 — Registro somente leitura, equipe e convites simulados.

## Verificação realizada

- Navegação das 14 referências conferida no navegador.
- Layout das telas mais densas conferido em 1440, 1024 e 390 px, sem overflow horizontal da página.
- Aprovação de mentor: duas conferências obrigatórias, confirmação, resultado, desfazer disponível e evento de auditoria.
- Editor: adicionar etapa vazia bloqueia a confirmação de publicação.
- Sessões Fundador e Revisor; acesso direto de Revisor a Usuários negado; menu restrito por papel.
- Menu mobile: conteúdo do fundo inerte durante abertura do diálogo e foco no botão de fechamento.
- Smoke efêmero dos handlers de operações: privacidade, decisões, conflito de versão, compensação e permissões. Sem adicionar suíte automatizada de frontend.

Os gates finais e eventuais limites restantes são registrados em `validation.md`. Mock de permissão não representa autorização de produção.
