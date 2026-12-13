# SPEC — API e integração do Nortly Admin

Data: 24/10/2026. Estado: proposta completa para revisão; implementação não iniciada.

## Objetivo e escopo

Transformar o preview das 14 telas do Admin em um painel operacional usando a API Nortly existente. As decisões devem persistir, respeitar permissões no servidor, registrar auditoria e afetar o domínio correspondente.

Repositórios de implementação:

- API: `/Users/devgabriel/Desktop/side-projects/nortly-api`.
- Admin: `/Users/devgabriel/Desktop/side-projects/nortly-web/admin`.
- Componentes compartilhados do mesmo web podem ser reutilizados, preservando o design system.

**O projeto móvel `nortly-app` não faz parte deste trabalho. Alterações no frontend do web app `app.nortly.com.br` também não entram automaticamente no escopo.** Seus possíveis ajustes estão em [web-impact.md](web-impact.md), separados por necessidade e justificativa. A API continuará atendendo esse web app; preservar seus contratos e testar regressão faz parte do trabalho de backend.

Base verificada: API `1495164`, web/Admin `4ecf51c`. Fontes: [de/para completo](../admin/api-depara.md), [SPEC visual](../admin/spec.md), HTML preservado em `design-source/admin/` e `CLAUDE.md` de ambos os repositórios. Esta SPEC complementa o preview e é a referência das propostas de integração. Não presume que o snapshot local corresponde ao deploy atual.

## Entregas e limites

1. Sessão administrativa real, capacidades, MFA e auditoria.
2. Mentores e propostas de trilhas integrados, com histórico e decisões consistentes.
3. Editor completo, rascunhos, prévia, publicação e versões compatíveis com o conteúdo existente.
4. Moderação, contas, configurações, equipe e overview persistidos.
5. Builds independentes, migrações compatíveis, testes e procedimento de liberação.

Ficam fora: outro backend, migração geral de repositórios, redesenho do web do aluno, aplicativo móvel, gateway de pagamentos real, substituição dos avaliadores de IA, acesso a currículos/áudios/mensagens privadas e migração automática de alunos entre versões de conteúdo.

## Decisões propostas para tornar o plano executável

São recomendações desta SPEC, não decisões de produto anteriormente confirmadas. Os valores devem ser revisados junto ao plano antes da implementação da capacidade correspondente.

| ID  | Proposta                                                                                                                             | Consequência                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| D01 | Fundador e Revisor, com capacidades verificadas no servidor                                                                          | `User.role=admin` sozinho não concede acesso ao novo painel                                                        |
| D02 | Google no Admin; TOTP obrigatório; sessão isolada                                                                                    | Login/logout do Admin não encerra sessão do web do aluno                                                           |
| D03 | Sessão: 30 min sem atividade humana, máximo 8h; MFA recente de 10 min para ações críticas                                            | Substitui a hipótese não confirmada de 8h de inatividade do protótipo; polling não prolonga sessão                 |
| D04 | Revisão de mentor: 5 dias úteis, seg–sex, America/Sao_Paulo, sem calendário de feriados nesta versão; reaplicação em 7 dias corridos | Reaproveitar regra existente de reaplicação; tornar cálculo de prazo explícito                                     |
| D05 | Desfazer decisões elegíveis em 10 min; denúncia vence em 48h corridas; convite vale 48h                                              | Prazos calculados pelo servidor, retornados em UTC/ISO                                                             |
| D06 | Revisor pode suspender por 7 dias apenas dentro de uma denúncia; Fundador escolhe 1–30 dias na conta                                 | Banimento e exclusão são operações distintas, exclusivas do Fundador                                               |
| D07 | Publicação imutável; matrícula fixada à revisão recebida                                                                             | Nova publicação vale para novas matrículas; alunos atuais não são migrados automaticamente                         |
| D08 | Proposta de mentor permanece simples; conversão explícita para rascunho editorial                                                    | Aprovar proposta não publica catálogo; não inventar tarefas/quiz na conversão                                      |
| D09 | Exposição mínima: identidade operacional e campos de perfil permitidos; sem conteúdo de IA privado                                   | Contagens individuais de IA do preview ficam ocultas até definição específica de política                          |
| D10 | Um aviso global textual publicado por vez; flags de capacidades previamente cadastradas                                              | Sem HTML arbitrário, segmentação avançada ou criação livre de flags                                                |
| D11 | Auditoria operacional por 365 dias; evidência por até 30 dias após resolução, reduzida/expurgada no fechamento quando aplicável      | Configuração revisável; não equivale a afirmação de conformidade legal; nunca reter conteúdo privado desnecessário |
| D12 | Notificações de decisões pelo centro existente; convites por canal de e-mail real com outbox                                         | Adapter de log não conta como entrega; escolher/configurar provedor é dependência operacional                      |

Valores D01–D12 são versionados na documentação. Mudança de decisão exige atualizar contrato, tarefas e aceites afetados, sem interpretar o mock como regra obrigatória.

## Matriz de capacidades

| Capacidade                                                    | Revisor                | Fundador |
| ------------------------------------------------------------- | ---------------------- | -------- |
| Ver overview das filas autorizadas                            | Sim                    | Sim      |
| Listar/decidir candidaturas de mentores                       | Sim                    | Sim      |
| Listar/decidir propostas de mentores                          | Sim                    | Sim      |
| Converter proposta, editar/publicar/restaurar catálogo        | Não                    | Sim      |
| Ver casos de denúncia e evidência pública autorizada          | Sim                    | Sim      |
| Ignorar/remover conteúdo; suspender 7 dias dentro do caso     | Sim                    | Sim      |
| Buscar contas, aplicar sanção fora de denúncia, banir/excluir | Não                    | Sim      |
| Configurações, parceiros, flags, avisos                       | Não                    | Sim      |
| Equipe, convites, auditoria global                            | Não                    | Sim      |
| Histórico de decisão de item que pode revisar                 | Sim, projeção limitada | Sim      |

Não permitir alteração do próprio papel nem revogação/rebaixamento concorrente do último Fundador ativo. O servidor omite métricas, links e campos proibidos; ocultar botões é apenas apresentação.

## Requisitos e aceite

Todos os requisitos abaixo pertencem ao escopo completo. P1 identifica a primeira entrega operacional; P2 identifica entregas posteriores, sem torná-las opcionais.

### INT-01 — Transporte e contratos do Admin (P1)

Como operador, quero que o painel use a API real com o padrão técnico do web existente.

- Quando mock estiver desligado, consultas/mutações devem chegar à API configurada, sem header de cenário ou dados simulados.
- Quando a API retornar dados, o service deve validar `unknown` com Zod e adaptar explicitamente o DTO ao modelo visual.
- Quando várias requisições receberem 401, deve haver um refresh compartilhado e uma repetição por requisição, sem loop em autenticação.
- Quando uma decisão falhar, manter formulário, informar o erro e não anunciar sucesso. 403, 409 e 422 têm estados distintos.
- Quando sair, expirar ou perder acesso, limpar todo cache protegido, inclusive em falha de logout.

### INT-02 — Identidade e sessão administrativa (P1)

- Quando uma conta Google sem vínculo/convite válido entrar, negar domínio administrativo.
- Quando o OAuth terminar, retornar apenas à origem Admin permitida, sem onboarding do aluno.
- Quando login/logout ocorrer no Admin, os cookies do aluno devem permanecer independentes.
- Quando sessão atingir inatividade/duração absoluta, negar acesso; consultas automáticas não prolongam indefinidamente a sessão.
- Quando houver uma escrita autenticada, exigir origem autorizada e proteção CSRF da sessão administrativa.

### INT-03 — Autorização e equipe ativa (P1)

- Quando um integrante for revogado/rebaixado, a próxima chamada deve respeitar o estado atual, mesmo com token emitido anteriormente.
- Quando Revisor chamar endpoint de Fundador ou manipular ID, negar sem vazar dados.
- Quando dois Fundadores tentarem remover o último acesso simultaneamente, no máximo a alteração permitida deve confirmar.
- As três rotas administrativas legadas devem receber a mesma proteção, sem caminho alternativo usando só o papel genérico.

### INT-04 — MFA, recuperação e bootstrap (P1)

- Quando Google estiver validado mas MFA pendente, liberar somente contexto temporário de configuração/desafio/recuperação.
- Quando matrícula TOTP for confirmada, ativar o segundo fator e emitir códigos de recuperação de uso único, exibidos uma vez.
- Código inválido, reutilizado ou tentativas acima do limite devem ser recusados sem emitir sessão operacional.
- Quando recuperar por código ou reset assistido, revogar sessões anteriores e exigir nova matrícula quando o fator tiver sido perdido.
- Criar primeiro Fundador por comando operacional restrito, idempotente e auditado, sem endpoint público de promoção. Prever recuperação operacional excepcional documentada.
- Banir/excluir conta, gerir privilégios e resetar MFA exigem verificação recente, calculada no servidor.

### INT-05 — Auditoria, concorrência e entrega (P1)

- Quando mutação crítica confirmar, alteração, evento de auditoria e intenção de notificação devem ter sido gravados na mesma transação.
- Quando auditoria/outbox falhar, a alteração não confirma. Falha posterior de entrega não reexecuta a decisão.
- Quando repetir a mesma chave de idempotência e payload, retornar o resultado anterior; payload divergente ou versão obsoleta gera 409.
- Quando duas decisões concorrerem, só uma confirma; frontend apresenta o estado atualizado e preserva o texto digitado para reconciliação.
- Desfazer é compensação auditada, ligada ao evento original; só restaura efeitos ainda compatíveis e dentro do prazo. Banimento, exclusão e publicação não usam o undo genérico.
- Auditoria é somente leitura; não contém tokens, segredos MFA, currículo, áudio ou evidência integral. Entrega informa pending/sent/failed sem sucesso fictício.

### INT-06 — Mentores (P1)

- Listar candidaturas por situação, busca e cursor, com detalhe/histórico autorizado.
- Usar LinkedIn, cargo e justificativa realmente enviados pelo aluno. Remover obrigatoriedade de empresa/experiência não coletadas.
- Aprovação exige checklist verificável; recusa exige motivo. Persistir ator, datas, versão e motivo separado da candidatura.
- Quando houver reaplicação, preservar a candidatura anterior e aplicar o prazo existente de 7 dias.
- Decisão atualiza selo/estado/diretório na API. O backend expõe resultado e motivo sem remover campos consumidos pelo web atual.

### INT-07 — Propostas de trilhas (P2)

- Manter proposta identificada por mentor/carreira, com etapas textuais e estados review/approved/adjust/refused.
- Decisão exige versão/motivo; reenvio não apaga versões anteriores e respeita uma proposta em revisão por mentor.
- Quando Fundador converter proposta aprovada, criar rascunho ligado à origem uma única vez. Copiar somente dados existentes.
- Conversão para carreira existente parte da revisão publicada e aplica mudanças explícitas; não substitui automaticamente toda a carreira.
- Proposta aprovada não deve ser mostrada como conteúdo publicado. Múltiplas trilhas independentes por carreira exigiriam outro produto/modelo e ficam fora desta versão.

### INT-08 — Editor, publicação e progresso (P2)

- Rascunho permite conteúdo incompleto; publicação exige árvore completa, IDs/referências válidos, ordem coerente, XP 30–60 e exatamente 3 perguntas por tarefa, cada uma com alternativas válidas e uma correta.
- Editar/preservar metadados da carreira, etapas, leitura, tópico, headline, durações, questões, explicações, materiais, certificações e recomendações.
- Quando publicar, criar revisão imutável e mudar a revisão vigente atomicamente. Falha mantém a anterior.
- Matrículas existentes continuam na revisão original. IDs, tentativas, XP, streak e conclusão existentes não são apagados nem recalculados retroativamente.
- Restaurar cria novo rascunho a partir da versão escolhida; publicar essa restauração não reatribui matrículas.
- Despublicar bloqueia novas matrículas, preservando acesso dos já matriculados. Remoção de conteúdo nocivo é uma operação de moderação independente.
- Prévia usa projeção editorial somente leitura, sem chamar conclusão, corrigir tentativa real, gerar XP ou enviar gabarito no DTO público do aluno.

### INT-09 — Denúncias e moderação (P2)

- Quando aluno denunciar comunidade ou recomendação, criar/atualizar caso administrativo com source/targetType/targetId preservados.
- Cobrir post, reply, room e member da comunidade, além de recomendação; registrar motivo e contagem sem expor lista de denunciantes ao Revisor.
- Agrupar ocorrências abertas do mesmo alvo; não duplicar sanção por múltiplas denúncias.
- Ao remover, ocultar alvo nas consultas e links diretos pertinentes. Ao suspender, aplicar restrição no domínio de conta.
- Alvo removido/expurgado aparece como indisponível, mantendo metadados permitidos. Retenção e compensação não podem ressuscitar conteúdo já expurgado.
- Caso retorna prazo absoluto, histórico, versão e ações permitidas. Suspensão exige duração/alcance explícitos; undo preserva alterações posteriores.

### INT-10 — Contas e sanções (P2)

- Busca/detalhe exclusivos de Fundador, com projeção mínima. Não reutilizar endpoints pessoais para consultar outro usuário.
- Suspensão temporária, reativação, banimento e fechamento são estados/operações distintos.
- Quando suspenso/banido/fechado, login e operações protegidas do web devem ser recusados pelo backend conforme política, sem depender de botão oculto. Suspensão expira pelo relógio do servidor, mesmo se job atrasar.
- Reativar revoga apenas suspensão temporária elegível; não desfaz banimento/fechamento implicitamente.
- Exclusão exige confirmação e MFA recente, revoga sessões e acompanha processamento/retries. Reaproveitar fechamento/expurgo de 30 dias, com estado observável e sem undo administrativo.

### INT-11 — Parceiros e flags (P2)

- Parceiro possui identidade, URL HTTPS, disponibilidade e vínculo explícito a material/recomendação; pausar impede novas associações e suprime links afiliados pausados na projeção de recursos, sem apagar histórico.
- Não exibir contagem fictícia de cliques: métrica só aparece após existir coleta real. Instrumentação de cliques e mudança de navegação do web ficam no impacto separado.
- Flags iniciais: novas análises de currículo, novas entrevistas e criação de salas. Catálogo fechado; alteração versionada e auditada.
- Quando flag desligar, backend recusa nova execução e mantém resultados existentes; entrevista/sala já iniciada pode terminar. Contrato retorna indisponibilidade estruturada.

### INT-12 — Avisos e disponibilidade pública (P2)

- Fundador salva rascunho, pré-visualiza, publica e retira aviso textual, com versão e datas.
- No máximo um aviso global publicado; publicação/retirada atualiza contrato de configuração consumível pelo web, sem exigir deploy da API.
- Publicar aviso não envia push/e-mail automaticamente. Exibição no frontend do aluno depende da tarefa separada em web-impact.
- Configuração destinada ao web nunca expõe flags internas, equipe, métricas ou rascunhos.

### INT-13 — Convites e gestão de equipe (P2, bootstrap em P1)

- Convite tem token armazenado como hash, papel atribuído pelo servidor, validade e uso único. Reenvio revoga token anterior.
- Aceite exige Google com e-mail verificado correspondente; vínculo de identidade persistido impede promoção só por nome/domínio.
- Aceite só ativa acesso operacional após MFA; convite inválido/expirado/revogado/usado tem resposta própria.
- Revogação encerra sessões; mudança de papel é efetiva na próxima operação. Reset de MFA assistido exige outro Fundador e MFA recente.

### INT-14 — Overview e listas (P2)

- Listas têm filtros/paginação no servidor, ordenação estável e limites; query keys incluem parâmetros.
- Filas e prioridades vêm das consultas reais e respeitam a mesma autorização dos detalhes.
- Cada métrica inclui definição e período; dado indisponível é omitido/indicado, nunca substituído por zero fictício.
- Revisor recebe apenas filas/atividade permitidas. Não receber dados exclusivos para depois escondê-los no frontend.

### INT-15 — Privacidade e preservação (P1 transversal)

- Nome/e-mail/plano/status são identidade operacional de conta para Fundador; perfil adicional segue permissões de campo. Revisor recebe apenas identificação necessária à revisão/moderação.
- Currículo, resultados textuais de IA, áudio e conversas privadas não entram no Admin.
- Segredos/códigos/evidência não ficam em logs, URLs ou rascunhos persistidos no navegador. Formulário de edição pode ficar em memória após 409.
- Expurgo de conta também considera snapshots de evidência/outbox e identificação em auditoria; conservar somente metadados mínimos autorizados.

### INT-16 — Compatibilidade e liberação (P1 transversal)

- Migrações são aditivas, com backfill verificável e compatibilidade entre versões durante rollout; nunca usar seed destrutivo para implantar.
- Manter URLs e campos obrigatórios do web atual. Mudanças em suas telas/consumo ficam documentadas separadamente.
- Produção do Admin usa API real, build separado e permissões negativas testadas. Módulo não entregue fica indisponível explicitamente.
- API passa seu gate completo; Admin e web existente passam checks e regressão aplicável. Testar no navegador com mock desligado.

## Definição de pronto e limites da liberação

Primeira entrega: INT-01–06 e controles transversais INT-15/16 demonstrados com Fundador e Revisor, Google/MFA, candidatura real, decisão auditada e acesso revogado.

Entrega completa API + Admin: INT-01–16 implementados, com dependências do web identificadas por funcionalidade. Não chamar de fluxo ponta a ponta a exibição de aviso ou motivo no web enquanto sua tarefa separada não tiver sido incorporada e validada.

O [PLAN](plan.md) define arquitetura, modelos e rollout; [contratos](contracts.md) define a superfície proposta; [tarefas](tasks.md) define entregas/dependências/aceites. Nenhum documento autoriza por si só publicação ou operações em contas reais.
