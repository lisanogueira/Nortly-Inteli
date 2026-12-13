# Nortly Admin — validação do preview

Data: 24/10/2026. Resultado: Marco A concluído; integração administrativa real pendente.

## Gates

| Verificação                                                                 | Resultado                                                                         |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Gate do web existente (`npm run check`, executado no início de `check:all`) | Aprovado: TypeScript, ESLint sem warnings, formatação, estrutura e build          |
| `npm run check:admin` após correções                                        | Aprovado: TypeScript, ESLint, formatação, estrutura e build com mocks desativados |
| `npm run build:admin:mock`                                                  | Aprovado                                                                          |
| Artefato padrão servido por Vite preview                                    | Exibiu “Painel ainda não conectado”, sem habilitar operações administrativas      |
| Artefato de demonstração servido por Vite preview                           | Entrada simulada + código + visão geral concluídos no navegador                   |
| `git diff --check`                                                          | Aprovado                                                                          |

## Verificações no navegador

As 14 referências foram acessadas: entrada, visão geral, mentores, pedido, trilhas, editor, revisão, denúncias, denúncia, usuários, conta, configurações, equipe/auditoria e estados.

As telas densas (visão geral, lista de mentores, editor, denúncia, usuários, equipe e configurações) foram verificadas em 1024 e 390 px, além da revisão em desktop de 1440 px. Nenhuma apresentou overflow horizontal da página. Tabelas mantêm sua rolagem local.

Fluxos conferidos:

- Aprovar mentor exige as duas conferências; diálogo confirma a decisão; sucesso atualiza situação e habilita desfazer; evento aparece na auditoria sem recarregar o app.
- Adicionar etapa sem tarefas impede confirmar a publicação da trilha e apresenta o motivo do bloqueio.
- Fundador e Revisor conseguem entrar no modo simulado. Revisor não recebe os itens de navegação exclusivos; acesso direto a Usuários mostra “Sem permissão” e caminho de retorno.
- Sair da sessão retorna à entrada. O menu mobile usa diálogo modal e mantém o fundo inerte.
- Selecionar fila vazia e erro no preview apresenta os estados correspondentes; voltar ao cenário normal recupera a visão geral.
- Smoke efêmero dos handlers de operações confirmou projeção privada, decisão, conflito de versão, compensação e permissão negativa.

## Limites desta entrega

- Sessões Google, segundo fator, convites e efeitos administrativos são simulados por MSW. Nenhum convite ou notificação real foi enviado.
- Dados em memória são repostos ao recarregar a página ou usar “Reiniciar dados”. A sessão de demonstração é separada por origem e fica em sessionStorage.
- `dist-admin` contém o último build executado. O último comando de build desta validação foi `build:admin:mock`; para gerar o artefato padrão novamente, executar `build:admin`.
- A API, banco, AWS e cliente OAuth de produção não foram alterados nem validados por esta entrega. B01–B10 continuam no PLAN.
- Não foi adicionada suíte automatizada de frontend, conforme a política atual do projeto. As inspeções funcionais e visuais acima complementam os gates estáticos.
