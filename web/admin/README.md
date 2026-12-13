# Nortly Admin

Aplicativo administrativo no mesmo repositório do web, com entrypoint, router, contexto de sessão e build próprios. Reutiliza o design system em `../src/shared`.

## Executar o preview

```sh
npm ci
npm run dev:admin:mock
```

Abra `http://127.0.0.1:5181`. Escolha Fundador ou Revisor, continue pelo Google simulado e use `123456` no desafio. Nenhum acesso real ao Google ou a dados da API é feito neste modo.

O seletor no topo permite testar filas vazias, falhas, conflitos, acesso negado e sessão expirada. As mutações usam MSW e dados em memória. Navegação interna preserva os dados; “Reiniciar dados” ou recarregar a página repõe as fixtures. A sessão simulada fica em sessionStorage da origem local e é removida ao sair.

## Escopo entregue

As 14 referências do HTML estão representadas: entrada, visão geral, mentores/pedido, trilhas/editor/revisão, denúncias/detalhe, usuários/conta, parcerias/avisos, auditoria/equipe e catálogo de estados.

Decisões simuladas atualizam filas e registros de auditoria. Revisor não acessa contas, configurações ou auditoria global. O menu mobile usa diálogo com foco contido e fechamento por Escape. Publicação de trilhas valida etapas, XP e alternativas corretas.

## Validar

```sh
npm run check:all
npm run build:admin:mock
```

O primeiro comando verifica o web atual e o Admin. O segundo gera um artefato de demonstração em `dist-admin`; não é um painel conectado à produção.

O build padrão (`npm run build:admin`) deixa o painel indisponível para operações até a integração administrativa real. Não habilitar `VITE_API_MOCK` no deploy de produção. O pipeline atual do aluno continua publicando `dist` conforme `amplify.yml`.

## Próximas integrações

Google administrativo, segundo fator real, política de sessão, equipe e auditoria no servidor; depois os contratos dos domínios. Consulte `.specs/features/admin/spec.md` e `plan.md`. Os endpoints `/__admin/*` existem somente nos handlers de demonstração.
