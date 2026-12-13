# Admin — integração com a API

Conferência completa dos três lados, contratos e inventário de todas as operações: [De/para API × Admin × app do aluno](api-depara.md).

Auditoria local em 24/10/2026: web `d96bb49`, API `1495164`. Esta análise não confirma a versão em produção. Nenhuma alteração de banco, segredo ou infraestrutura foi feita.

## Resultado

Manter a mesma API NestJS. O Admin é outro cliente com autorização própria no servidor. Há uma base reutilizável para mentores e revisão de trilhas; o restante exige contratos administrativos e algumas mudanças de domínio. Trocar apenas a URL do Axios não integra o painel.

## Contratos existentes

Fonte: `nortly-api/src/admin/controllers/admin.controller.ts` e `dtos/admin.dto.ts`. Todos exigem sessão autenticada e papel `admin`.

| Endpoint real                                 | Entrada/saída                                                          | Aproveitamento                         |
| --------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------- |
| `GET /admin/reviews`                          | `{ mentorships, trails }`, somente pendentes                           | Base da fila de candidaturas e revisão |
| `POST /admin/mentorships/:userId/decision`    | `{ decision: 'verified' \| 'refused' }` → `{ userId, status }`         | Decisão de candidatura                 |
| `POST /admin/mentor-trails/:trailId/decision` | `{ decision: 'approved' \| 'adjust' \| 'refused' }` → `{ id, status }` | Decisão de proposta do mentor          |

A candidatura retorna `userId`, `name`, `email`, `linkedinUrl`, `jobTitle`, `reason`, `submittedAt`. A trilha retorna `id`, `mentorId`, `mentorName`, `name`, `careerId`, `steps: string[]`, `submittedAt`.

O frontend simulado espera outros contratos: `/__admin/mentors`, `/trails`, `/session`, detalhes completos, versões, motivo de decisão e desfazer. Empresa e experiência da candidatura também não existem no DTO real. Não preencher dados ausentes com valores fictícios nem usar o motivo da candidatura como motivo da decisão.

## Mapa por capacidade

| Área               | Base existente na API                                           | Falta para o painel                                                                                 |
| ------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Sessão             | Google/GitHub OAuth, cookies HttpOnly, refresh rotativo, guards | Sessão administrativa, Fundador/Revisor, MFA, vínculo ativo da equipe e revogação                   |
| Mentores           | Candidatura, fila pendente, decisão, selo verificado            | Detalhe/histórico, filtros/paginação, motivo/checklist, auditoria, notificações e eventual desfazer |
| Revisão de trilhas | Proposta do mentor e decisão                                    | Conteúdo detalhado, mensagem de ajustes, histórico e relação explícita com publicação               |
| Editor oficial     | `Career → Stage → Task → Question/QuestionOption`               | Escrita administrativa, rascunhos, versões, publicação e preservação de progresso                   |
| Denúncias          | Registro de denúncia; ocultação para quem denunciou/bloqueou    | Fila administrativa, evidência, resolução, remoção global, sanções e auditoria                      |
| Usuários           | Conta, privacidade, fechamento e expurgo                        | Busca administrativa mínima, suspensão/banimento/reativação e autorização das ações                 |
| Parcerias e avisos | Materiais com URL/afiliado e notificações de domínio            | Gestão de parceiros, flags e avisos persistidos e consumidos pelo produto                           |
| Equipe e auditoria | Papel genérico `admin`                                          | Membros, convites, capacidades, MFA e eventos administrativos imutáveis                             |
| Visão geral        | Fatos nos módulos existentes                                    | Agregações autorizadas e definição de períodos/SLA                                                  |

## Pontos que mudam a integração

### Autenticação

`/auth/me` não informa papel/capacidades. O callback OAuth sempre retorna a `APP_URL`, com redirect para onboarding quando necessário. O papel usado pelos guards vem do JWT; o banco é consultado para fechamento da conta, mas não para revalidar o vínculo administrativo.

Criar uma sessão administrativa que derive papel e capacidades no servidor. O seletor de papel, e-mail preenchido e código fixo do preview não entram no fluxo real. Validar equipe ativa e MFA em cada operação administrativa. O retorno OAuth deve usar um destino permitido associado ao state, sem aceitar uma URL arbitrária fornecida pelo cliente.

Definir cookies e refresh administrativos junto ao contrato: os cookies atuais do aluno usam os mesmos nomes na API. Reutilizá-los sem isolamento pode fazer login/logout de um cliente afetar o outro. O refresh atual só recebe o cookie no path configurado, normalmente `/auth`; um novo `/admin/auth/refresh` precisa de seu próprio escopo consistente.

### Editor

`MentorTrail.steps` é `string[]`: aprovar essa proposta muda seu status, mas não cria etapas/tarefas no catálogo. Não converter `approved` em “conteúdo publicado para alunos” sem implementar essa ligação.

O catálogo oficial tem conteúdo mais rico do que o formulário atual: resumo e dia a dia da carreira; duração, leitura, tópico e headline da tarefa; explicação da questão, materiais e certificações. O editor deve conseguir carregar/salvar sem perder esses campos. A publicação precisa preservar IDs e fatos de progresso; não apagar/recriar tarefas que já têm tentativas para simular uma edição.

### Decisões e concorrência

As decisões atuais verificam o estado e depois executam um update por ID, dentro de transação. Há teste para repetição sequencial, mas não proteção explícita contra duas decisões simultâneas nesse caminho. Adicionar trava ou atualização condicional com versão; responder `409` para estado obsoleto.

Persistir ator, motivo, antes/depois e data na mesma transação da decisão. “Desfazer” exige uma operação de compensação autorizada, prazo validado pelo servidor e teste de conflito; não é apenas alterar o status no cliente.

### Moderação e contas

`Moderation.hiddenFor` é ocultação por usuário, não remoção global do conteúdo. Denúncia não tem estado de resolução no modelo atual. Fechamento de conta já executa efeitos em comunidade, salas e assinatura; não equivale a suspensão reversível. Reaproveitar os serviços de domínio por seus exports públicos e adicionar casos de uso administrativos explícitos.

## Sequência de execução

Reaproveitar também as regras existentes: reaplicação de mentoria após 7 dias, prazo informado de revisão de 5 dias úteis e expurgo de conta em 30 dias. Reaplicação hoje sobrescreve o pedido anterior, portanto histórico administrativo exige persistência adicional. Evidência de moderação precisa considerar que o fechamento de conta remove conteúdo e denúncias do autor.

Manter os controllers administrativos em `/admin/*`, com regras e escrita nos módulos donos (`content`, `mentorship`, `community`, `account`), consumidos pelos exports públicos em `index.ts`.

1. **B01 + B02:** sessão administrativa, vínculo/capacidades, MFA e auditoria. Contratos separados do aluno, retorno OAuth permitido e testes de acesso negado/revogação.
2. **B03:** primeira fatia real de mentores: fila/detalhe → checklist/motivo → confirmação → decisão persistida → histórico. Ampliar os endpoints existentes mantendo compatibilidade com consumidores atuais.
3. **B04 + B05:** revisão e editor. Fechar modelo de conteúdo/versionamento antes da escrita. Validar que publicar altera o catálogo consumido pelo aluno e preserva progresso.
4. **B06 + B07:** denúncias e contas, com efeitos reais no produto e projeções mínimas de dados privados.
5. **B08 + B09 + B10:** configurações, equipe e agregados. Contagens derivadas das consultas reais, sem números do mock.

Em cada fatia, definir DTOs e testes da API antes de adaptar os schemas/services do Admin. Funcionalidades ainda não integradas permanecem explicitamente indisponíveis no modo real.

## Trabalho no cliente e ambiente

- `admin/src/shared/lib/http.ts`: trocar o transporte mock por configuração de API, refresh deduplicado e erros de sessão. Cabeçalho de cenários apenas no mock.
- `admin/src/features/auth`: habilitar consulta real; substituir login simulado pelos contratos administrativos. Hoje a query de sessão só é habilitada com `VITE_API_MOCK=true`.
- Services/schemas das features: adaptar aos contratos reais, IDs retornados e datas ISO. Não assumir UUID ou gerar IDs persistidos no cliente.
- `admin/vite.config.ts`: configurar proxy local coerente com os paths dos cookies, caso usado. Ainda não há proxy da API nesse app.
- Produção: origem do Admin explicitamente no CORS, URL de retorno permitida no servidor e build separado `dist-admin`. O CORS existente já aceita múltiplas origens. Não colocar Client Secret no frontend.

## Verificação exigida ao implementar

API: unitários dos casos de uso, integração HTTP e gate `npm run check`. Cobrir usuário comum, equipe revogada, papel insuficiente, MFA incompleto, refresh, concorrência, auditoria e efeitos no produto. Os testes atuais de Admin cobrem 401/403, fila, decisões, validação e repetição sequencial; foram lidos, não executados nesta auditoria.

Cliente: checks dos dois apps e navegação real com mock desligado, incluindo expiração, erro de mutação, conflito, atualização de fila e regressão do login/onboarding do aluno.

## Referências locais verificadas

- API: `src/admin/`, `src/auth/controllers/auth.controller.ts`, `src/auth/guards/`, `src/auth/cookies.ts`, `src/auth/domain/user-view.ts`.
- Domínio: `src/mentorship/mentorship-decisions.ts`, `src/mentorship/repositories/`, `src/content/interfaces/content.repository.ts`, `src/community/moderation.ts`, `src/community/controllers/moderation.controller.ts`, `src/account/use-cases/delete-account.use-case.ts`, `prisma/schema.prisma`.
- Cliente: `admin/src/features/*/services/`, schemas de sessão/mentor/trilha, `admin/src/features/auth/hooks/admin-session-provider.tsx` e `admin/src/shared/lib/http.ts`.
