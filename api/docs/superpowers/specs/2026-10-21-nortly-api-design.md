# Nortly API: desenho do backend

Data: 2026-10-21. Status: aprovado pelo dono. Itens adiados em `docs/backlog.md`.

## 1. Intenção

Hoje o `nortly-web` roda inteiro sobre o MSW (`src/mocks`): rotas, regras de negócio e dados vivem no navegador, em `localStorage`. Caminhos `src/...` citados como contrato ou referência são do web, em `/Users/devgabriel/Desktop/side-projects/nortly-web`. O objetivo é criar o backend real, `nortly-api`, e fazer o web inteiro funcionar contra ele, rodando localmente, para validar o produto de ponta a ponta antes de publicar.

O mock era só mock. Ele tem atalhos e dados inventados (lista na seção 9). O backend não copia o mock: ele implementa as regras de verdade, com o mock e os schemas do web servindo de contrato de referência.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**

- Todas as telas do web funcionando contra a API real, local, com dados persistidos em Postgres.
- Todas as regras de negócio no servidor. O web só exibe.
- Seed rico o bastante para percorrer todos os fluxos do `design-source/web/mapa-dos-fluxos` (conteúdo pode ser lorem ipsum).
- Testes no padrão do catalogo-os: unitário por use-case e integração por endpoint.

**Não-objetivos (desta entrega)**

- Publicação (EC2 + RDS): o dono ajusta depois. O desenho só não pode impedir esse destino.
- Integrações reais: OAuth Google/GitHub, IA (currículo e entrevista), e-mail, push/WhatsApp e gateway de pagamento ficam simulados atrás de interfaces.
- App mobile. Ele virá depois, via BFF ou wrapper.
- Loja/cobrança real (decisão de gateway em aberto).
- Telas novas no web que o design não tem (tela de redefinir senha, fluxo de bio do mentor): estão em `docs/backlog.md`.
- Antifraude de timer/minutos de estudo além das checagens da seção 6.
- Observabilidade (OpenTelemetry) e rate limit: estão em `docs/backlog.md`.

**Anti-objetivos (o que tornaria a entrega um fracasso mesmo funcionando)**

- Regra de negócio calculada no web, ou o web dependendo de dado fixo que deveria vir da API.
- Reproduzir os atalhos do mock (trilha que não avança, carreiras com as mesmas tarefas, ranking e notificações inventados).
- Um backend que não siga a arquitetura modular do catalogo-os, ou com o Prisma vazando para fora da camada de dados.

## 3. Decisões do dono

| Tema                 | Decisão                                                           |
| -------------------- | ----------------------------------------------------------------- |
| Framework            | NestJS                                                            |
| Banco                | Postgres (RDS no futuro)                                          |
| ORM                  | Prisma                                                            |
| Repositório          | Separado: `nortly-api`                                            |
| Arquitetura          | Monolito modular no padrão do `catalogo-os/api`                   |
| Destino futuro       | EC2 + RDS                                                         |
| Ambiente local       | docker compose                                                    |
| Clientes             | Só web agora; mobile depois via BFF/wrapper                       |
| Integrações externas | Simuladas atrás de interface                                      |
| Testes               | Sim, no padrão do catalogo-os                                     |
| Contrato             | Sem pacote compartilhado: cada repo tem seus schemas zod          |
| Conteúdo             | Vira seed do banco; lorem ipsum aceito; seed melhor que o do mock |
| Web                  | Adaptado nesta mesma entrega                                      |
| Sessão               | JWT em cookie httpOnly; o web usa `withCredentials`               |
| Privacidade          | Perfil público por padrão: todas as flags começam ligadas         |
| OAuth simulado       | E-mail opcional só em dev; sem e-mail entra como Ana              |

## 4. Restrições

- Referência de arquitetura: `/Users/devgabriel/Desktop/ramada/catalogo-os/api` (ler `api/CLAUDE.md`, `docs/adr/0007-backend-architecture.md` e `api/eslint.config.ts`).
- Contrato de referência no web: `src/features/*/schemas` (formato das respostas), `src/features/*/services` (chamadas) e `src/mocks/*.handlers.ts` (rotas, códigos de erro). Corpo de erro sempre `{ code, message, details? }` (`src/shared/lib/api-error.ts`); o web decide pelo `code`.
- O Vite do web já faz proxy de `/api` para `http://127.0.0.1:3333`, removendo o prefixo. A API escuta na porta 3333 e expõe as rotas sem `/api` (`/auth/me`, `/trail`...). Local, web e API ficam na mesma origem pelo proxy.
- Regras do produto: `CLAUDE.md` do web (seção "Regras de negócio") e `design-source/docs/cobertura-mvp.txt`.
- Convenções do dono: sem comentários no código, arquivos com até 250 linhas, kebab-case, commits em inglês (Conventional Commits), decisões novas em ADR.

## 5. Arquitetura

### 5.1 Stack

Igual ao `catalogo-os/api`, trocando Drizzle por Prisma: Node 22, TypeScript strict, NestJS + Fastify, zod para validação de entrada e saída, argon2id para senha, jose para JWT, nestjs-cls para contexto da requisição, nestjs-pino para log, vitest (+ unplugin-swc) com Testcontainers e supertest, eslint com `boundaries`, `import-x`, `check-file` e a regra `no-comments`, prettier e lefthook.

### 5.2 Módulos e camadas

Mesma receita do catalogo-os: `src/<módulo>/` com `controllers/`, `use-cases/` (um `execute()` por classe, teste obrigatório), `interfaces/` (interface + token Symbol), `repositories/`, `services/` (integrações), `dtos/`, `domain/` (funções puras), `guards/`, `<módulo>.module.ts` e `index.ts` como API pública. Módulos só conversam pelo `index.ts` do outro. `scripts/check-structure.ts` e as regras de `boundaries` garantem a receita.

Adaptação ao Prisma: o client do Prisma só pode ser importado em `src/database` e nos `repositories/` (arquivos `prisma-*.repository.ts`). `src/database` expõe o serviço de transação e o tipo `Tx` (o client transacional), que os use-cases passam aos repositórios, como no catalogo-os. Interfaces de repositório não expõem tipos do Prisma.

Sem schema por tenant: um único schema Postgres.

Módulos previstos (o builder pode dividir ou juntar, mantendo as fronteiras):

| Módulo          | Responsabilidade                                                                    |
| --------------- | ----------------------------------------------------------------------------------- |
| `auth`          | Login por e-mail, OAuth simulado, sessão, logout, esqueci a senha, guards           |
| `onboarding`    | Carreiras para escolha, descoberta, lista de espera, cadastro e conclusão           |
| `content`       | Carreiras, etapas, tarefas, quiz, materiais, certificações, recomendações (leitura) |
| `trail`         | Progresso do usuário na trilha, abertura e conclusão de tarefa, quiz                |
| `progress`      | Eventos de XP, nível, streak, atividade diária, timer, bônus                        |
| `ranking`       | Ranking semanal (atual e passado)                                                   |
| `album`         | Figurinhas: desbloqueio, visto, compartilhar                                        |
| `community`     | Posts, respostas, curtidas, denúncias, bloqueios, pessoas, mentores públicos        |
| `rooms`         | Salas de estudo: criar, entrar, sair, lembrar, cancelar, minutos de estudo          |
| `mentorship`    | Pedido de selo, decisão, trilha de mentor                                           |
| `ai-tools`      | Cota, análise de currículo, entrevista                                              |
| `billing`       | Planos, assinatura, cancelamento, renovação                                         |
| `profile`       | Perfil, privacidade, avatar, conexões, conta, exclusão                              |
| `notifications` | Preferências, notificações persistidas, lembretes                                   |
| `shell`         | `GET /me/summary` (agregador)                                                       |
| `storage`       | Object storage (MinIO local, S3 depois)                                             |
| `mail`          | Envio de e-mail simulado                                                            |
| `jobs`          | Rotinas agendadas                                                                   |
| `admin`         | Decisões de revisão (mentor e trilha de mentor)                                     |
| `health`        | Liveness e readiness                                                                |

`progress` é o núcleo: `trail`, `rooms` e o timer chamam seus use-cases exportados para lançar XP e contar dia de estudo.

### 5.3 Transversais

- Env validado com zod no boot (token `ENV`); relógio via token `CLOCK` (testes controlam o tempo).
- Fuso do produto: `America/Sao_Paulo` para dia de streak, semana do ranking, mês da cota de IA e horários de sala e lembrete.
- Erros: `AppError` e subclasses, filtro global respondendo `{ code, message, details? }`; validação zod falha com 422 e o `code` que o web espera em cada rota (lista em `src/mocks/*.handlers.ts`).
- IDs: conteúdo de seed usa slugs estáveis (`back-end`, `servidores-e-apis`...); registros criados em uso usam ULID.
- Log com redação de cookie, authorization e set-cookie.

### 5.4 Sessão

- Access token JWT de 15 min em cookie httpOnly; refresh token opaco com rotação e detecção de reuso em outro cookie (path restrito ao refresh), como no catalogo-os.
- `SameSite=Lax`; `Secure` obrigatório em produção. CORS com credenciais configurável por env (localmente o proxy evita CORS).
- Guard global; rotas abertas marcadas como públicas (onboarding público, login, OAuth, esqueci a senha, health).
- Quando vier o mobile, o BFF poderá aceitar `Authorization: Bearer` com o mesmo JWT.
- O web chama 401 → `unauthorizedHandler`; o builder define no web o fluxo de refresh silencioso antes de tratar a sessão como expirada.

### 5.5 Integrações simuladas

Cada uma é uma interface com um adaptador falso registrado no módulo. Trocar pelo real depois não mexe em use-case.

| Interface                                        | Falso desta entrega                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provedor OAuth (Google, GitHub)                  | Aceita um e-mail opcional, só fora de produção (decisão do dono). Sem e-mail, devolve a identidade da Ana, como hoje. Com e-mail, devolve uma identidade derivada dele (sujeito estável por provedor + e-mail). `POST /auth/oauth/:provider` e o cadastro com `method: google/github` encontram ou criam o usuário por essa identidade, então quem se cadastra pelo Google consegue sair e entrar de novo. O web ganha, só em dev, um campo de e-mail opcional nesses botões. O fluxo de redirect real fica para depois |
| Conexões LinkedIn/GitHub do perfil e da mentoria | Conecta sem sair do app                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Analisador de currículo                          | Extrai texto e pontua de forma determinística pelo conteúdo. Arquivo nunca é persistido (regra: apagado após a análise)                                                                                                                                                                                                                                                                                                                                                                                                 |
| Avaliador de entrevista                          | Pontua pelas durações recebidas. Sem áudio (o contrato não envia áudio)                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Gateway de pagamento                             | Aprova, exceto cartão terminado em `0002` (mantém o estado de recusa testável)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| E-mail                                           | Loga o conteúdo (esqueci a senha gera token e loga o link)                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Push/WhatsApp                                    | Loga o envio e grava a notificação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Object storage                                   | MinIO local pela interface S3 (avatar)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## 6. Regras de negócio

Valores numéricos ficam em configuração (o preço é configurável por regra do produto).

**Trilha**

- Cada carreira tem suas próprias etapas e tarefas. Nada é compartilhado entre carreiras.
- Etapa atual = primeira etapa com tarefa não aprovada. Tarefas abrem em sequência: só a primeira não aprovada fica `current`; as seguintes ficam `locked`.
- Abrir ou concluir tarefa bloqueada → 409 `task_locked`. Tarefa já aprovada pode ser refeita sem ganhar XP (`alreadyCompleted`).
- Conclusão exige uma resposta por pergunta; aprova com 2 de 3 acertos. Tentativas ilimitadas; reprovar marca `failedLastAttempt`. O gabarito nunca sai em `GET /tasks/:id`.
- Trilha concluída quando todas as tarefas de todas as etapas estão aprovadas e a carreira está publicada por completo.
- Carreira não publicada (front-end) só aceita lista de espera.

**XP, nível e streak**

- XP fixo por tarefa (30 a 60), só na primeira aprovação. +50 ao aprovar a última tarefa de uma etapa. +100 a cada 7 dias seguidos de streak. Timer não dá XP.
- XP é um histórico de eventos (tarefa, etapa, bônus); total e semanal saem dele.
- Nível: nível 2 com 100 XP; cada nível pede 50 XP a mais que o anterior (fórmula em `src/mocks/db/rules.ts`).
- Streak conta o dia (fuso SP) com uma tarefa aprovada, 15 min de timer ou 15 min em sala. Continua se o último dia contado foi ontem; senão volta a 1. Mostra zero se o último dia contado é anterior a ontem. `atRisk` = streak > 0 e hoje ainda não contado. Recorde guardado.
- Atividade diária de 0 a 3 por dia (para o mapa de 42 dias), como no mock.
- Timer: `activeSeconds` ≥ 900 conta o dia. Sem endpoint de início; o valor do cliente é aceito.

**Ranking**

- Semanal por XP ganho na semana (segunda 00:00 a domingo 23:59, fuso SP), calculado do histórico. Sem job de reset.
- Mostra apelido e XP, top 20, a posição do usuário e quanto falta para a posição acima. `?week=last` usa a semana anterior real.

**IA**

- Cota por ferramenta por período: 1 no grátis, 10 no pago. Só conta uso concluído com sucesso. Período do grátis renova no dia 1 (fuso SP); do pago, no dia da assinatura (`cobertura-mvp.txt`). Uma única função de período serve `/ai/usage` e `/plans`.
- Troca de plano no meio do período (decisão do redator): ao assinar, começa um período pago novo a partir da data da assinatura e os usos anteriores não contam; ao voltar para o grátis, vale o mês corrente e contam os usos feitos nele.
- Currículo: PDF até 5 MB, multipart (campos atuais do contrato). Arquivo descartado após a análise; só o resultado fica salvo.
- Entrevista: perguntas por carreira; resultado salvo; `DELETE` remove a sessão.

**Plano**

- R$ 19,90/mês por padrão (configurável). Assinar, cancelar no fim do período, desfazer o cancelamento. Renovação +1 mês; cancelada vira grátis no fim do período (job).

**Comunidade e salas**

- Texto de 1 a 1000 caracteres. Tags e carreiras das salas vêm do conteúdo, não de lista fixa.
- Denúncia e bloqueio escondem o conteúdo só para quem denunciou ou bloqueou. Bloqueio tem um único registro e vale em toda parte (posts, pessoas, mentores, salas, conta).
- Sala: `day` + `time` viram um horário real (fuso SP). Capacidade 8. Estado calculado pelo horário: agendada, ao vivo, cheia. Entrar só ao vivo. Criador lembra a própria sala automaticamente; só o criador cancela.
- Minutos de estudo na sala: o servidor não aceita mais minutos que o tempo desde a entrada.

**Mentoria**

- Pedido de selo: `none → pending → verified | refused`. Revisão em até 5 dias úteis (só informativo); refusado pode pedir de novo após 7 dias. Só verificado envia trilha de mentor (`review → approved | adjust | refused`).
- Perfil público de mentor (decisão do redator): recomendações de etapa apontam para um usuário mentor verificado real; `helpedCount` é a soma dos "ajudou" nas recomendações dele; `answers` é a quantidade de respostas dele na comunidade; `trailsPublished` conta trilhas de mentor aprovadas; `bio` é um campo do perfil de mentor, preenchido pelo seed (nenhum fluxo coleta bio ainda). Recomendações existem só no seed por enquanto.
- Decisões vêm de endpoints `admin` protegidos por papel `admin` (sem tela; usados por script ou HTTP). Os endpoints `/mentorship/prototype` e `/mentorship/trail/prototype` e os controles de protótipo do web saem.

**Perfil, notificações e conta**

- Perfil público por padrão (decisão do dono, inverte a regra "privado por padrão" do mock e do `CLAUDE.md` do web): todas as flags de privacidade começam ligadas e são respeitadas em toda parte. `showRanking` desligada tira a pessoa do ranking dos outros (e da contagem de posições); `showAvatar` e `showCareer` controlam foto, nome de exibição e carreira em posts, respostas, salas e perfil de pessoa, inclusive de mentores. Desconectar provedor desliga a flag de exibição dele. O `CLAUDE.md` do web e os textos do web que falam em "privado por padrão" são atualizados nesta entrega.
- Notificações persistidas e geradas por eventos reais (resposta em post seu, sala começando, streak em risco, lembrete diário). Push no máximo 2 por dia; streak em risco às 21:30; lembrete diário no `reminderTime` do usuário.
- Exclusão de conta: a conta fica inacessível na hora (sessões revogadas); um job apaga todos os dados do usuário em até 30 dias, incluindo posts, respostas, resultados de IA, álbum e sessões de sala.
- Na janela de 30 dias (decisão do redator): posts, respostas, presença em ranking e salas somem para os outros na hora; e-mail e telefone ficam livres para novo cadastro na hora.
- Sem idade mínima. Login só Google, GitHub e e-mail.

**Figurinhas**

As 13 regras de desbloqueio do mock (`src/mocks/album.handlers.ts:54-72`), calculadas a partir de fatos reais. O desbloqueio é gravado com data na primeira vez que a condição é verdadeira.

## 7. Jobs agendados

Instância única, então cron em processo é suficiente (atrás de uma interface, para trocar por fila depois). Rotinas:

- Renovação e expiração de assinatura.
- Lembrete diário e streak em risco (respeitando preferências e o limite de 2 por dia).
- Aviso de sala começando em 15 min para quem pediu lembrete.
- Expurgo de contas excluídas há 30 dias.

Ranking, streak e cota não precisam de job: são calculados do histórico.

## 8. Seed

`npm run db:seed` recria o banco local do zero. Texto pode ser lorem ipsum; estrutura e números precisam ser realistas.

- 4 carreiras: back-end (6 etapas), cloud (6), dados (5) publicadas; front-end não publicada. Cada etapa com 4 a 6 tarefas (XP de 30 a 60, minutos, leitura), 3 perguntas por tarefa com 3 opções, gabarito e explicação. Cada etapa com materiais, certificações e uma recomendação de mentor.
- Descoberta: as 6 perguntas do mock (`src/mocks/onboarding-discovery.ts`).
- Usuária demo Ana (`ana@nortly.dev` / `nortly123`), no meio da trilha de back-end, com streak, XP na semana e histórico, num estado próximo ao do design.
- Usuário admin para as decisões de revisão.
- Uns 20 usuários concorrentes com XP nesta semana e na passada (ranking real), membros da comunidade com posts e respostas, mentores verificados, salas ao vivo e agendadas relativas à hora do seed.
- Perguntas de entrevista por carreira.

## 9. Atalhos do mock que o backend corrige

Lista completa levantada no mapeamento; todos são corrigidos:

1. Etapa atual sempre a primeira (trilha nunca avança).
2. Carreiras compartilhando etapa e IDs de tarefa.
3. `GET /tasks/:id` sem bloqueio; conclusão aceita qualquer quantidade de respostas.
4. Dois registros de bloqueio diferentes.
5. Contadores de resultados salvos desligados dos resultados reais.
6. Notificações geradas a cada leitura.
7. Ranking, mentores e semana passada fixos ou multiplicados.
8. Salas criadas nunca ficam ao vivo; minutos de membros inventados.
9. Bônus "recebido" sem vir do histórico.
10. Comportamentos de teste do mock (arquivo com "erro" no nome, entrevista falhando na primeira, latência artificial).
11. Exclusão de conta deixando dados para trás.
12. Tags e carreiras fixas no código.
13. `/ai/usage` e `/plans` calculando uso de formas diferentes.

## 10. Mudanças no web nesta entrega

- `npm run dev` passa a usar a API real por padrão; o MSW continua disponível como opção (`VITE_API_MOCK=true`, por exemplo um script `dev:mock`) para `design:shoot` e `design:compare`. Divergência futura entre mock e API é aceita.
- Fluxo de refresh de sessão no cliente HTTP.
- Remoção dos controles de protótipo da mentoria.
- Ajustes que a API real exigir (dados que o mock nunca produzia, como a segunda etapa).
- Mudança de contrato só quando necessária para corrigir um atalho do mock; cada mudança atualiza o schema e o service do web na mesma entrega.
- `npm run check` do web continua verde.

## 11. Repositório e ambiente local

- Pasta: `/Users/devgabriel/Desktop/side-projects/nortly-api`, git próprio.
- `docker-compose.yml` com Postgres 17 e MinIO (com criação do bucket). A API roda no host com `npm run dev` na porta 3333.
- `npm run check` (typecheck, lint, format, estrutura, testes unitários com cobertura, integração e build) é a definição de pronto, como no catalogo-os.
- `CLAUDE.md` próprio com comandos, camadas e regras; ADRs em `docs/adr/`, começando pelo desenho da arquitetura (incluindo Prisma no lugar do Drizzle).

## 12. Testes

- Unitário: cada use-case com fakes das interfaces, sem Nest e sem banco. As regras da seção 6 são testadas aqui.
- Integração: cada endpoint contra Postgres real (Testcontainers), com app Nest completo e supertest, validando status, `code` de erro e formato da resposta conforme os schemas do web.

## 13. Pronto quando

- `npm run check` verde no `nortly-api` e no `nortly-web`.
- Todos os endpoints usados pelo web implementados e cobertos por teste de integração.
- Com `docker compose up`, `db:seed`, API e web rodando, os seis fluxos do mapa (onboarding e cadastro, trilha e tarefas, progresso, ranking e álbum, comunidade, salas e mentoria, IA e plano, conta) funcionam do começo ao fim sem MSW.

## 14. Deixado para o builder

Versões exatas das dependências; divisão fina dos módulos; modelagem das tabelas no Prisma; biblioteca de cron; duração de uma sala ao vivo e ciclos de foco; detalhes do refresh silencioso no web; como o seed gera lorem ipsum; formato do endpoint admin; limiar de cobertura.
