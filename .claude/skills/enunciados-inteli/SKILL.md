---
name: enunciados-inteli
description: Estrutura e checklist para escrever enunciados de redação no formato do Eixo Perfil do vestibular do Inteli. Use ao criar ou revisar propostas do Writing Lab (api/src/writing-lab/domain/essay-prompts.ts e services/prompt-templates.ts).
---

# Enunciados no formato do Eixo Perfil

## Estrutura (três parágrafos, separados por linha em branco)

1. **Enquadramento institucional**: uma frase que começa com "Aqui no Inteli, acreditamos que" e liga um valor (transformação, autoconhecimento, colaboração, curiosidade, protagonismo, impacto) a experiências de vida.
2. **Convite**: pede UMA experiência concreta e pessoal (um projeto, uma dificuldade, uma descoberta, uma escolha, um despertar). Pode abrir com uma referência cultural curta (filme, livro, filosofia, ciência), explicada em uma ou duas frases.
3. **Perguntas encadeadas (2 a 4)**: como a pessoa lidou com a situação ou o que ela despertou; como isso moldou escolhas e aspirações; que papel têm a tecnologia e o Inteli; como agir com outras pessoas para transformar a realidade.

## Regras

- Nunca copie frases dos enunciados oficiais. O teste `copiedFromOfficial` (janela de 8 palavras, em `domain/official-prompts.ts`) precisa continuar retornando `null`.
- O enunciado tem de caber em 450 a 600 palavras de resposta.
- Nada de temas polêmicos nem de pedidos de dados pessoais sensíveis.
- `focus`: a competência treinada, em até 5 palavras. `tips`: 2 dicas específicas + `rubricTip`.

## Rubrica oficial (por redação, até 40 pontos)

- 10 pontos: gramática, coesão, coerência, estrutura textual e contextualização.
- 30 pontos: argumentação, capacidade analítica e pensamento crítico.
- Nota zero em qualquer redação elimina. O texto final precisa ser autoral.

## Depois de editar

Rode `npx vitest run src/writing-lab` na pasta `api`.
