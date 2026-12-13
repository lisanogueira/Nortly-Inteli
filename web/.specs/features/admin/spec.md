# Nortly Admin — SPEC

Data: 24/10/2026. Status: rascunho revisável para planejamento.

## Decisão e objetivo

Criar uma experiência administrativa própria no mesmo repositório do Nortly Web, reutilizando o design system e a API existente. A equipe deve conseguir revisar mentores e conteúdo, tratar denúncias e operar contas com acesso limitado pelo seu papel e decisões rastreáveis.

Confirmado na conversa: mesmo repositório, experiência Admin separada, padrão visual e estrutural do projeto. Proposta técnica: entrypoint, router e build próprios; domínio futuro `admin.nortly.com.br`. O domínio e a hospedagem ainda não foram provisionados.

Este trabalho entrega SPEC e PLAN. Implementação, publicação e mudanças em contas reais são etapas posteriores.

## Fonte e grau de confirmação

Referência fornecida: `/Users/devgabriel/Downloads/Design system do app de carreira tech (1).html`. O pacote contém 14 pranchas do painel. Os textos e estados foram extraídos dos templates HTML sem executar seus scripts.

As telas abaixo são o escopo proposto a partir desse arquivo. Regras operacionais, prazos, notificações e permissões presentes no protótipo são propostas de produto, não evidência de implementação nem decisões adicionais já aprovadas.

Padrão de implementação: `CLAUDE.md`, `src/shared/ui`, `src/app/styles.css` e receita de features do repositório. Dados pessoais, nomes e contagens do protótipo são exemplos e não devem virar dados de produção.

## Catálogo de telas

Rotas propostas relativas à origem do Admin; poderão ser ajustadas antes da implementação.

| Prancha            | Rota proposta               | Conteúdo e ações                                                     |
| ------------------ | --------------------------- | -------------------------------------------------------------------- |
| Entrar             | `/entrar`                   | Google, equipe autorizada, desafio de segundo fator, acesso recusado |
| Visão geral        | `/`                         | Filas, prazos, métricas e atividade recente                          |
| Mentores           | `/mentores`                 | Pendentes, verificados e recusados                                   |
| Pedido de mentor   | `/mentores/$userId`         | Dados públicos autorizados, checklist, aprovação e recusa            |
| Trilhas            | `/trilhas`                  | Filtros por autoria/situação e acesso à edição/revisão               |
| Editor de trilha   | `/trilhas/$trailId/editar`  | Etapas, tarefas, quizzes, rascunho, prévia e publicação              |
| Revisar trilha     | `/trilhas/$trailId/revisar` | Conferência, aprovação, ajustes, recusa e despublicação              |
| Denúncias          | `/denuncias`                | Fila aberta/resolvida e origem do conteúdo                           |
| Denúncia           | `/denuncias/$reportId`      | Evidência permitida, histórico e decisão com motivo                  |
| Usuários           | `/usuarios`                 | Busca, filtros, plano e contagens de uso                             |
| Conta              | `/usuarios/$userId`         | Dados autorizados, suspensão, reativação e exclusão                  |
| Parcerias e avisos | `/configuracoes`            | Parcerias, recursos disponíveis e avisos do app                      |
| Auditoria e equipe | `/equipe`                   | Registro de ações, membros, papéis e convites                        |
| Estados            | Catálogo de desenvolvimento | Vazio, erro, sem permissão, conflito, sessão expirada e busca vazia  |

A prancha Estados é uma referência transversal, não um item adicional no menu de produção. Configuração e recuperação do segundo fator ainda precisam de fluxos complementares.

## Papéis propostos

| Capacidade                                        | Revisor                           | Fundador |
| ------------------------------------------------- | --------------------------------- | -------- |
| Ver filas e prioridades autorizadas               | Sim                               | Sim      |
| Revisar mentores e trilhas de mentores            | Sim                               | Sim      |
| Resolver denúncias e aplicar suspensão temporária | Sim, dentro da denúncia           | Sim      |
| Editar/publicar conteúdo oficial do Nortly        | A confirmar; negado até definição | Sim      |
| Consultar usuários e detalhes de contas           | Não                               | Sim      |
| Banir definitivamente ou excluir conta            | Não                               | Sim      |
| Gerir parcerias, recursos e avisos                | Não                               | Sim      |
| Consultar auditoria global e administrar equipe   | Não                               | Sim      |

O papel é atribuído pela equipe no servidor; cadastro comum nunca concede privilégios. Revisor não recebe métricas, registros ou links que exponham áreas exclusivas de Fundador. A API decide também quais campos de cada objeto podem ser retornados.

## Requisitos e critérios de aceite

### ADM-01 — Aplicativo administrativo independente

Como integrante da equipe, quero acessar o painel diretamente, sem passar pelo onboarding do aluno.

- Quando a origem do Admin for aberta, deve carregar seu próprio router e layout.
- Quando abrir ou atualizar uma rota interna, ela deve resolver corretamente no desenvolvimento e na hospedagem.
- Os builds de aluno e Admin devem ter saídas separadas e continuar usando os mesmos componentes e tokens reutilizáveis.
- O shell administrativo não monta XP, tutorial, revelação de figurinhas ou menu do aluno.

### ADM-02 — Identidade, acesso e segundo fator

- Quando uma conta Google não autorizada tentar entrar, o servidor deve negar acesso administrativo.
- Quando o segundo fator estiver pendente, nenhuma API administrativa deve liberar dados ou alterações.
- Quando a equipe remover um acesso ou reduzir um papel, a próxima operação administrativa deve respeitar a alteração; não depender apenas de um papel antigo no JWT.
- Quando a sessão expirar, a tela deve pedir autenticação novamente, preservando apenas rascunhos permitidos, sem persistir credenciais ou evidências sensíveis no navegador.
- A indicação “Segundo fator ativo” deve refletir estado validado pelo servidor. O mecanismo de configuração, recuperação e revogação precisa existir antes do uso real.
- O protótipo propõe expiração após 8 horas sem atividade. Prazo e definição de atividade aguardam decisão operacional.

### ADM-03 — Layout e linguagem do Nortly

- Todas as telas seguem as pranchas fornecidas, os tokens existentes e os componentes compartilhados adequados.
- Tipografia Gabarito/Instrument Sans/DM Mono; cartões sem borda, cores sem gradiente e botão principal com degrau, conforme o DS existente.
- Tabelas, menus, formulários e diálogos devem funcionar com teclado, foco visível e nomes acessíveis.
- Validar visualmente em 1440, 1024 e 390 px; sem sobreposição de textos, botões ou tabelas. No espaço estreito, usar navegação recolhida e rolagem de tabela controlada.
- Todos os textos são pt-BR via i18next; datas, números e moedas seguem os helpers do projeto.

### ADM-04 — Estados transversais e decisões concorrentes

- Quando uma consulta carregar, falhar ou retornar vazia, deve apresentar o estado correspondente e ação útil.
- Quando outro integrante já tiver decidido o mesmo item, uma nova decisão deve ser recusada pelo servidor, a interface deve atualizar o registro e mostrar o desfecho permitido ao papel atual.
- Quando uma mutação falhar, a tela deve manter o formulário e mostrar feedback; nunca apresentar sucesso antes da confirmação do servidor.
- Botões em andamento devem impedir envio repetido. API deve assegurar que repetição ou concorrência não duplique efeitos.

### ADM-05 — Visão geral

- Exibir contagens reais de filas, prioridades e atividade permitidas ao papel atual.
- Cada prioridade deve levar ao item correspondente; métricas devem indicar período e definição.
- Números do protótipo aparecem somente no modo mock. Métrica indisponível não é exibida como zero real.

### ADM-06 — Mentores

- Listar e abrir candidaturas por situação; guardar checklist e decisão com ator, motivo e momento.
- Aprovação exige as verificações obrigatórias definidas para o pedido. Recusa exige motivo compreensível para a pessoa.
- Decisão bem-sucedida atualiza fila e detalhe. Notificações devem informar entrega pendente/falha sem repetir a decisão.
- O protótipo propõe revisão em 5 dias úteis, novo pedido após 7 dias de recusa e desfazer em 10 minutos. Essas regras exigem confirmação e suporte do servidor.

### ADM-07 — Trilhas e revisão de conteúdo de mentores

- Filtrar por autoria e estado; abrir editor oficial ou revisão conforme o registro e o papel.
- Aprovar, recusar e pedir ajustes devem transicionar o estado no servidor; ajustes/recusa incluem pontos ou motivo para o autor.
- Publicação/despublicação deve preservar o progresso existente e registrar a decisão.
- A prévia de aluno deve ser somente leitura, sem concluir tarefas ou gerar XP.

### ADM-08 — Editor e versões de trilhas

- Editar rascunhos de etapas, tarefas e quizzes sem alterar imediatamente a versão publicada.
- Publicação bloqueia etapas vazias, XP fora de 30–60 e perguntas sem exatamente uma alternativa correta.
- Validar a estrutura completa de quizzes segundo as regras reais da API; o protótipo isolado não substitui essa validação.
- Ao publicar, gerar uma versão consistente. Se falhar, a versão anterior permanece disponível.
- Definir associação de progresso com versões e estratégia de restauração antes de habilitar publicação real.

### ADM-09 — Moderação

- Listar denúncias abertas/resolvidas e abrir apenas as evidências que a política permitir.
- Aplicar decisão com motivo, prazo e alcance explícitos; suspensão/remoção devem ser refletidas no produto.
- Banimento definitivo fica restrito ao Fundador. A denúncia e o registro de auditoria preservam o histórico da decisão.
- O protótipo propõe SLA de 48 horas, notificação do desfecho e desfazer em 10 minutos. A janela de desfazer precisa de operação compensatória auditada, não apagamento do histórico.

### ADM-10 — Usuários e contas

- Buscar e filtrar contas, abrir somente campos autorizados, exibir contagens de uso e situação.
- Suspender/reativar exige motivo e confirmação; a API precisa efetivar a restrição nas operações afetadas.
- Exclusão restrita ao Fundador deve informar irreversibilidade e efeitos, revogar acesso e iniciar processamento rastreável.
- A promessa do protótipo de apagar dados em até 30 dias depende de política e processamento definidos; não anunciar cumprimento sem implementação verificável.

### ADM-11 — Parcerias, recursos e avisos

- Gerir parcerias com indicação transparente no produto; pausar deve respeitar a política definida para recomendações existentes.
- Desativar recursos deve funcionar no backend e produzir mensagem adequada no app do aluno.
- Criar, pré-visualizar, publicar e retirar avisos. Publicar aviso não implica enviar push automaticamente.
- Toda alteração tem autorização específica e registro de auditoria.

### ADM-12 — Equipe e auditoria

- Fundador pode convidar integrante e escolher papel; convite tem validade, uso único e possibilidade de revogação.
- O protótipo propõe validade de 48 horas. Definir primeiro Fundador e recuperação antes da operação real.
- Toda mutação administrativa registra ator, alvo, ação, resultado, motivo quando aplicável e horário, com dados sensíveis minimizados.
- A auditoria é somente leitura no produto; nenhuma API da aplicação permite editar/apagar eventos. Isso não equivale a proteção contra alteração direta por um operador do banco.
- Falha ao registrar a auditoria deve impedir a confirmação da mutação crítica; notificações externas podem ser processadas depois com reenvio controlado.

### ADM-13 — Privacidade e limites de acesso

- Não criar acesso administrativo a currículos, áudios de entrevista ou conversas privadas.
- A API deve projetar somente os campos permitidos, em vez de enviar dados completos para o frontend ocultar.
- O protótipo se contradiz: lista de usuários diz que perfil privado mostra só nome/e-mail/plano, mas a conta também mostra nível, carreira e último acesso. Definir uma matriz única antes da integração; até lá prevalece a exposição mínima.
- Não incluir informação privada em logs, URLs, rascunhos persistidos ou mensagens genéricas de erro.

### ADM-14 — Padrão técnico e validação

- Manter camadas app → routes → features → shared; lógica em hooks, visual em components, serviços com validação Zod e textos em i18n.
- Usar MSW para o preview de todos os estados e papéis, sem simular autorização em ambiente real.
- O frontend continua com a política atual de `CLAUDE.md`: sem nova suíte automatizada; gate `npm run check` e inspeção visual/funcional.
- Mudanças na API incluem testes de unidade/integração conforme as regras desse repositório, especialmente autorização, concorrência e efeitos das decisões.

### ADM-15 — Publicação independente

- Build e publicação do Admin não substituem o artefato do web público.
- Configurar origem permitida, retorno OAuth validado, cookies, fallback de rotas e API base para o Admin.
- Preview funcional com mocks e painel operacional em produção são entregas diferentes. Produção só aceita integrações reais validadas e nenhum acesso ampliado por configuração de mock.

## Entregas propostas

1. **Preview completo:** as 14 referências representadas, fluxos navegáveis e estados mock, com comparação visual.
2. **Primeiro fluxo real:** acesso administrativo seguro, auditoria e revisão de mentores ponta a ponta.
3. **Operação completa:** revisão/editor de trilhas, moderação, contas, configurações e equipe integrados conforme as dependências do PLAN.

Cobrança/gateway, acesso a mensagens privadas e uma migração geral dos outros projetos para monorepo não fazem parte deste escopo. Infraestrutura nova e envio real de convites/notificações pertencem à execução posterior, não à criação destes documentos.

## Decisões em aberto

| ID  | Decisão                                                                            | Impacta                |
| --- | ---------------------------------------------------------------------------------- | ---------------------- |
| D1  | Ordem de entrega das telas; catálogo inteiro ou recorte inicial                    | Priorização do preview |
| D2  | Matriz final Fundador/Revisor, edição oficial e consulta de resultados de decisões | ADM-02/07/12           |
| D3  | Primeiro Fundador, configuração/recuperação de MFA e sessões do aluno vs Admin     | ADM-02/12              |
| D4  | SLA: fuso, feriados, dias úteis e relógio de referência                            | ADM-05/06/09           |
| D5  | Desfazer, retenção, exclusão, notificações e tratamento de conteúdo já consumido   | ADM-06 a ADM-13        |
| D6  | Campos de perfil privado e evidências autorizadas em denúncias                     | ADM-09/10/13           |
| D7  | Versões de trilhas, preservação do progresso e restauração                         | ADM-07/08              |

Essas pendências podem coexistir com o preview visual. Cada integração real deve resolver as decisões que a afetam antes de ser considerada pronta.

## Definição de pronto

- Preview: catálogo coberto, fluxo principal e estados negativos demonstráveis, layout conferido nas três larguras e gates do frontend aprovados.
- Produção: critérios aplicáveis ADM-01 a ADM-15 demonstrados com API real, permissões negativas verificadas, registros de auditoria conferidos e regressão dos fluxos de aluno aprovada.
- Rastreabilidade de requisitos, dependências e validações: [PLAN](plan.md).
