# Nortly Admin — PLAN

Data: 24/10/2026. Status: Marco A implementado; integrações reais B01–B10 pendentes.

Escopo e critérios: [SPEC](spec.md). Prioridade inicial proposta: preview das telas, seguido por uma fatia real de mentores antes das demais integrações.

## Estado encontrado no código

Web: commit `f9334ed`, um app Vite, `src/app`, `src/routes`, `src/features` e `src/shared`. Não há experiência Admin implementada. Referências: `vite.config.ts`, `src/app/router.ts`, `src/routes/_app.tsx`, `CLAUDE.md`.

O login e o shell atuais pressupõem onboarding do aluno. Reutilizar diretamente essa composição levaria a redirects e componentes inadequados ao painel.

API auditada localmente: `../nortly-api`, commit `1495164`. Esse snapshot local não confirma o que está em produção.

| Capacidade                                    | Existe                                                | Lacuna para a SPEC                                                                  |
| --------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Proteção administrativa                       | `user`/`admin`, guards e `@Roles('admin')`            | Fundador/Revisor, capacidades e revogação imediata                                  |
| Sessão                                        | Cookies HttpOnly, refresh e JWT com papel             | `/auth/me` e DTO do usuário omitem papel/capacidades; falta contrato administrativo |
| Google OAuth                                  | Fluxo real do app do aluno                            | Destino administrativo permitido e fluxo sem onboarding                             |
| `GET /admin/reviews`                          | Candidaturas e trilhas pendentes                      | Filtros, paginação, histórico e contratos de detalhe                                |
| `POST /admin/mentorships/:userId/decision`    | `verified`/`refused`                                  | Checklist, motivo, ator, auditoria e regras complementares                          |
| `POST /admin/mentor-trails/:trailId/decision` | `approved`/`adjust`/`refused`                         | Mensagem ao autor, auditoria e fluxo completo de publicação                         |
| Outras áreas do painel                        | Não encontradas no controller administrativo auditado | Inventariar capacidades de domínio e expor contratos administrativos                |

Referências API: `src/admin/controllers/admin.controller.ts`, `src/admin/dtos/admin.dto.ts`, `src/auth/guards/auth.guard.ts`, `src/auth/domain/user-view.ts`, `src/auth/controllers/auth.controller.ts`, `src/mentorship/mentorship-decisions.ts`, `src/admin/admin.int.test.ts`.

O guard atual usa o papel do JWT; a alteração de privilégio não é revalidada imediatamente no banco. A sessão do Admin precisa de política própria antes de operações reais. Não foi encontrada implementação dedicada de MFA, equipe Fundador/Revisor ou auditoria administrativa na exploração realizada.

Hospedagem versionada do web: `amplify.yml` usa Node 22, `npm ci`, `npm run build` e publica `dist`. Não alterar esse destino para apontar ao Admin. O estado atual do Amplify não foi consultado nesta etapa.

## Arquitetura proposta

Adicionar um segundo app dentro de `admin/`, preservando o app existente na raiz do repositório. Cada app terá seu bootstrap, router, projeto TypeScript e saída de build. Compartilhar dependências e componentes adequados; não duplicar o design system.

Estrutura alvo, a validar no spike T02:

```text
nortly-web/
  src/                       # app do aluno existente
    app/
    routes/
    features/
    shared/                  # UI, tokens e utilitários reutilizáveis
  admin/
    index.html
    vite.config.ts
    tsconfig.json
    src/
      app/                   # bootstrap, providers e router do Admin
      routes/                # rotas finas
      features/              # auth, shell, overview, mentors, trails,
                             # moderation, users, settings, team
      mocks/                 # MSW do painel
  dist/                      # saída do aluno
  dist-admin/                # saída proposta do painel
```

Cada feature mantém interfaces, schemas, services, hooks, components, pages, i18n e index público. O Admin pode importar UI/utilitários compartilhados por alias explícito; nenhuma dependência do app do aluno para o Admin.

Cuidados que o spike deve resolver:

- Dois routers TanStack registram tipos globais. Manter projetos TS e árvores geradas separados; não reunir os dois registros na mesma compilação.
- Extrair apenas os tokens/estilos comuns hoje em `src/app/styles.css`, sem transportar estilos de shell específicos do aluno.
- Adaptar os caminhos do lint, as exceções das rotas, a descoberta de classes Tailwind, o gerador de rotas e `scripts/check-structure.ts` para os dois apps.
- Aproveitar o transporte HTTP com credenciais e o padrão de refresh; separar query clients, contexto de autenticação, destinos de redirect e caches. Confirmar política de cookies/sessão administrativa antes de copiar a sessão do aluno.
- Configuração de API, OAuth, CORS e cookies precisa aceitar a origem do Admin explicitamente. Cookies HttpOnly não devem ser ampliados para JavaScript ou expostos em `.env` do frontend.

Scripts propostos: `dev:admin`, `dev:admin:mock`, `build:admin`, `check:admin`. São nomes de tarefas a criar, não comandos existentes. `npm run check` deve continuar validando o app atual; a integração de CI deve validar ambos.

## Padrão visual e revisão

Reutilizar Button, Card, Chip, Dialog, TextField, Icon, Toast e os padrões de estado disponíveis em `src/shared/ui`. Novos componentes administrativos devem usar os mesmos tokens. Shell próprio com sidebar, identificação da equipe, indicação real de MFA e saída de sessão.

T01 importa uma referência estável do HTML e suas pranchas para `design-source/admin/`, mantendo a atribuição/licenças embutidas. Comparar com essa referência, não com uma interpretação genérica de dashboard.

Toda tela é entregue com estado principal e estados aplicáveis. Revisão visual em 1440, 1024 e 390 px, incluindo tabelas longas, textos extensos, menus e diálogos. O problema recente de sobreposição nos cards reforça que build aprovado não substitui inspeção no navegador.

## Estratégia de execução

**Marco A — Preview:** T01–T20. Dados MSW e navegação completa. Regras extraídas do protótipo identificadas como propostas; mocks não demonstram segurança real.

**Marco B — Primeira operação real:** resolver D2–D6 aplicáveis, entregar sessão/MFA/auditoria e mentores, reaproveitando os endpoints existentes sem ampliar implicitamente seus contratos.

**Marco C — Demais operações:** integrar um fluxo por vez. Não promover o painel inteiro a produção com botões simulados ou confirmação fictícia de ações.

## Tarefas do preview

T01–T20 implementadas no preview; execução e verificações em [tasks.md](tasks.md). Cada linha tem um entregável verificável. T02 é um spike de configuração; se revelar migração extensa, atualizar este plano antes de executá-la.

| Tarefa | Entregável e local                                   | Depende de | Reutiliza               | Aceite e validação                                                          | Requisitos |
| ------ | ---------------------------------------------------- | ---------- | ----------------------- | --------------------------------------------------------------------------- | ---------- |
| T01    | Referência e inventário em `design-source/admin/`    | —          | HTML fornecido          | 14 pranchas identificadas; fonte e licenças preservadas                     | ADM-03     |
| T02    | Build independente em `admin/`                       | T01        | Vite/TS/router atuais   | Ambos builds passam; routers sem colisão; reload de rota interna funciona   | ADM-01/15  |
| T03    | Base visual compartilhada                            | T02        | `src/shared/ui`, tokens | Mesmos tokens nos dois apps; comparação do aluno sem regressão              | ADM-03/14  |
| T04    | Regras de estrutura e scripts do Admin               | T02        | Lint/check-structure    | Exemplo de import proibido é rejeitado; checks cobrem ambos apps            | ADM-14     |
| T05    | Sessão mock e fixture de papéis em `admin/src/mocks` | T04        | MSW e padrões Zod       | Fundador, Revisor, sem acesso, MFA pendente e sessão expirada demonstráveis | ADM-02/04  |
| T06    | Shell administrativo                                 | T03, T05   | UI compartilhada        | Navegação por papel, menu responsivo e ausência de shell do aluno           | ADM-01/03  |
| T07    | Tela Entrar e desafio MFA mock                       | T06        | Formulários/validações  | Estados Google, código inválido, não autorizado e retorno ao painel         | ADM-02     |
| T08    | Catálogo de estados reutilizáveis                    | T06        | StatePanel/feedback     | Seis estados do protótipo e carregamento acessíveis por fixture             | ADM-04     |
| T09    | Página Visão geral                                   | T08        | Cards e formatação      | Filas/métricas mock navegáveis; dados restritos ausentes para Revisor       | ADM-05     |
| T10    | Página Mentores                                      | T08        | Padrões de listas       | Três situações, vazio, erro e abertura de pedido                            | ADM-06     |
| T11    | Página Pedido de mentor                              | T10        | Dialog, RHF/Zod         | Checklist obrigatório, motivo, confirmar/cancelar e conflito simulados      | ADM-06     |
| T12    | Página Trilhas                                       | T08        | Padrões de listas       | Filtros e destinos editor/revisão coerentes                                 | ADM-07     |
| T13    | Página Editor de trilha                              | T12        | Formulários/estados     | Rascunho, prévia e bloqueios de publicação demonstráveis                    | ADM-08     |
| T14    | Página Revisar trilha                                | T12        | Componentes de decisão  | Aprovar, pedir ajustes, recusar e conflito simulados                        | ADM-07     |
| T15    | Página Denúncias                                     | T08        | Padrões de listas       | Filtros e prazos mock coerentes                                             | ADM-09     |
| T16    | Página Denúncia                                      | T15        | Dialog e feedback       | Motivo, decisão, confirmação, conflito e limite de papel demonstráveis      | ADM-09/13  |
| T17    | Página Usuários                                      | T08        | Padrões de listas       | Busca/filtros e projeção mínima de dados privados                           | ADM-10/13  |
| T18    | Página Conta                                         | T17        | Formulários e Dialog    | Suspender/reativar/excluir simulados com confirmação e permissão            | ADM-10/13  |
| T19    | Página Parcerias e avisos                            | T08        | Formulários e toggles   | Pausar, prévia/publicação de aviso e erro de mutação simulados              | ADM-11     |
| T20    | Página Auditoria e equipe                            | T08        | Listas e Dialog         | Registro somente leitura, papéis, convite e expiração simulados             | ADM-12     |

Nenhuma dessas tarefas habilita efeitos reais na API.

Em T07–T20, lógica/serviços/fixtures são parte do entregável da página e devem seguir as camadas. Antes de executar uma página complexa, quebrar seu entregável em componentes e funções atômicos se ultrapassar uma unidade demonstrável. Não produzir componentes sem dados/estados apenas para preencher a lista de tarefas.

## Integrações reais: contratos antes da implementação

Os nomes de operações abaixo são alvos de contrato, não endpoints já existentes. Cada operação deve receber DTO, autorização, estados, auditoria, comportamento concorrente e verificação de integração próprios. As tarefas de API ficam em `../nortly-api`; as de cliente em `admin/src/features/<dominio>`.

| Pacote                    | Operações a especificar e implementar                                                                    | Dependências de integração | Critério de conclusão                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------- |
| B01 Sessão administrativa | Identidade/capacidades, retorno Google permitido, matrícula/desafio/recuperação MFA, expiração/revogação | D2, D3                     | Conta comum e MFA incompleto negados; conta da equipe entra sem onboarding; revogação efetiva |
| B02 Auditoria             | Registro transacional de decisões e consulta autorizada                                                  | B01, D2, D5                | Mutação crítica e auditoria consistentes; sem endpoint para editar/apagar eventos             |
| B03 Mentores              | Ampliar consulta/detalhe/decisão existentes, motivos e notificações                                      | B01, B02, D4–D6            | Fluxo de candidatura até decisão real, concorrência e campos privados verificados             |
| B04 Revisão de trilhas    | Detalhe, aprovação/ajustes/recusa, visibilidade/publicação                                               | B01, B02, D4, D5, D7       | Fluxo de mentor atualizado no app; progresso preservado                                       |
| B05 Editor oficial        | Rascunho, validação, prévia, publicação versionada e restauração                                         | B01, B02, D2, D7           | Publicação atômica e compatibilidade com progresso antigo demonstradas                        |
| B06 Moderação             | Fila, evidência, decisão, suspensão e compensação                                                        | B01, B02, D4–D6            | Decisão afeta o produto, não só o painel; acesso limitado à evidência                         |
| B07 Contas                | Busca/detalhe, suspensão/reativação, exclusão rastreável                                                 | B01, B02, D5, D6           | Restrição efetiva e processamento de exclusão observável                                      |
| B08 Configurações         | Parcerias, recursos e ciclo de vida de avisos                                                            | B01, B02, D2, D5           | App do aluno e API respeitam alterações; caches invalidados                                   |
| B09 Equipe                | Convite/aceite/revogação/alteração de papel                                                              | B01, B02, D2, D3           | Convite com validade/uso único; sem autoelevação; privilégio removido deixa de funcionar      |
| B10 Overview              | Agregados autorizados, períodos e filas/SLA                                                              | B03, B04, B06, B07         | Contagens conferem com consultas de origem; sem números fixos do design                       |

Esses pacotes são planejamento por capacidade, **não tickets atômicos prontos para execução**. Ao fechar as decisões, desdobrar cada operação em tarefa de endpoint/use-case e cliente correspondentes, com testes da API na mesma tarefa. Não inventar agora contratos ou quantidades de testes que ainda não existem.

## Validação, dependências e liberação

| Camada                   | Política atual / gate                                                  | Aplicação no plano                                                   |
| ------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Documentação desta etapa | Revisão de referências, rastreabilidade, Prettier e diff               | Nenhuma alteração de código ou infraestrutura                        |
| UI/mock (T03, T05–T20)   | Sem nova suíte automatizada no web; checks + inspeção visual/funcional | Validar cada página ao entregá-la, inclusive erro, vazio e restrição |
| Configuração (T02, T04)  | Build/typecheck/lint/estrutura de ambos apps                           | Não considerar pronta com apenas um app compilando                   |
| API (B01–B10)            | `npm run test`, `npm run test:int`, gate final `npm run check`         | Testes por operação, autorização negativa, conflito e efeitos reais  |
| Publicação               | Checks de ambos apps + smoke no ambiente real                          | Refresh de rota, Google/MFA, sessão, CORS e operação autorizada      |

Integração da API usa Testcontainers; exige ambiente Docker adequado. A implementação deve registrar quais comandos executou e quais ficaram pendentes. A ausência de suíte automatizada de frontend não dispensa inspeção no navegador.

Sequência de fundação: T01 → T02 → T03/T04 → T05 → T06 → T07/T08. A tabela de tarefas é a fonte única das dependências; T06 depende também de T03. As páginas após T08 respeitam as dependências específicas da tabela. Não há promessa de execução paralela.

Rastreabilidade conferida:

| Requisito | Preview/fundação  | Integração/verificação                  |
| --------- | ----------------- | --------------------------------------- |
| ADM-01    | T02, T06          | Smoke das duas origens                  |
| ADM-02    | T05, T07          | B01, B09                                |
| ADM-03    | T01, T03, T06–T20 | Comparação visual e responsividade      |
| ADM-04    | T05, T08          | Todos B01–B10, falhas e concorrência    |
| ADM-05    | T09               | B10                                     |
| ADM-06    | T10, T11          | B03                                     |
| ADM-07    | T12, T14          | B04                                     |
| ADM-08    | T13               | B05                                     |
| ADM-09    | T15, T16          | B06                                     |
| ADM-10    | T17, T18          | B07                                     |
| ADM-11    | T19               | B08                                     |
| ADM-12    | T20               | B02, B09                                |
| ADM-13    | T16–T18           | Projeções/autorizações B03–B07          |
| ADM-14    | T03, T04          | Gates dos dois repositórios             |
| ADM-15    | T02               | Pipeline separado e smoke de publicação |

Cobertura: 15 requisitos mapeados. Tarefas de preview têm entregável, dependências e aceite; pacotes de API permanecem explicitamente em nível de planejamento até os contratos serem definidos.

Publicar primeiro em ambiente de preview. Para produção, preparar pipeline que construa `dist-admin` separadamente do `dist` atual, fallback de SPA, domínio/certificado e configuração de API. Validar regressão de login, onboarding e navegação do aluno. Manter artefato anterior para rollback de frontend; migrações de API devem ser compatíveis com versões de cliente já publicadas.

Próxima etapa: resolver as decisões aplicáveis e detalhar B01–B03 para a primeira integração real. O preview não altera a API nem publica infraestrutura.
