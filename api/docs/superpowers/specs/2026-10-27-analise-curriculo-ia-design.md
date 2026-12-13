# Análise de currículo com IA real (Bedrock)

Data: 2026-10-27
Repositórios afetados: `nortly-api`, `nortly-web`, `nortly` (landing)

## Intenção

Hoje a ferramenta "IA" do Nortly não usa IA. `HeuristicResumeAnalyzer` conta seções e números e devolve três sugestões fixas (uma delas sempre fala de Back-end, qualquer que seja a carreira). `DurationInterviewEvaluator` olha só o tempo de cada resposta. O produto promete mais do que entrega.

Esta entrega troca a análise de currículo por um modelo de linguagem de verdade, via Amazon Bedrock, e tira a entrevista do ar como "Em breve" até existir uma versão real.

O que faz a análise valer mais do que colar o PDF num chat genérico: o Nortly sabe a carreira que a pessoa escolheu e em que ponto da trilha ela está. A análise é sempre "pronto pra vaga júnior de X", aponta trechos reais do currículo, entrega reescritas prontas e manda a pessoa de volta pra etapa da trilha que cobre o que falta. Quando a pessoa cola uma vaga, a análise vira um match de ATS contra aquela vaga, no espírito do projeto Chameleon (`~/Desktop/chameleon`).

## Objetivos

- Análise de currículo feita por LLM no Bedrock, atrás da porta `RESUME_ANALYZER`.
- Resultado amarrado à carreira da trilha da pessoa.
- Vaga opcional: com a descrição da vaga colada, a análise mede aderência a ela (palavras-chave, requisitos que faltam, termos para adotar).
- Checklist determinístico de legibilidade por ATS, sem LLM.
- Evolução: mostrar a nota anterior ao lado da atual.
- Entrevista marcada como "Em breve" no web e bloqueada na API.
- Política de privacidade da landing atualizada para dizer a verdade sobre o processamento.

## Não-objetivos (agora)

- Reescrita completa do currículo e geração de PDF pronto para ATS (Fase 2, decidida pelo dono para depois de ver se a análise contra vaga é usada).
- Entrevista por áudio, transcrição e avaliação de respostas (fica "Em breve"; decidido pelo dono por custo).
- Buscar dados reais de LinkedIn ou GitHub. O GitHub continua sendo só o handle informado.
- `nortly-app` (mobile): não está ligado à API (usa `src/data/mocks`), fica fora desta entrega.

## Anti-objetivos (falha mesmo funcionando)

- Inventar experiência, skill, número, cargo ou data. Regra herdada do Chameleon: só reformular o que está no currículo. Vale para `rewrite` e para qualquer texto sugerido.
- Apresentar nota de heurística como se fosse IA em produção. Se o Bedrock falhar, a análise falha; não cai na heurística.
- Mandar o currículo para fora da AWS.
- Guardar o texto do currículo ou da vaga no banco.
- Consumir a cota da pessoa quando a análise não foi entregue.

## Decisões do dono

- Provedor: Amazon Bedrock, na conta do projeto (`804260298245`, Region `us-east-2`), pago com os créditos do plano.
- Entrevista por áudio em standby, com "Em breve" na interface.
- Só a análise de currículo nesta entrega.
- Reescrita completa e PDF ficam para depois.
- Modelo: a escolha sai de um teste comparativo, não de preferência. O `modelId` fica em configuração.
- Inference profiles: só `us.*` é permitido (processamento em us-east-1, us-east-2 ou us-west-2, sempre nos EUA). `global.*` é proibido. Se a SCP do projeto bloquear `us.*`, os candidatos ficam só `openai.gpt-oss-120b-1:0` e `openai.gpt-oss-20b-1:0` em `ON_DEMAND` em `us-east-2`. Se o Bedrock exigir formulário de primeiro uso ou assinatura que o plano FREE não permite, segue direto para `gpt-oss`, sem ativar recursos avançados nem mudar de plano. (Recomendação do redator, aceita pelo dono com "ok".)

## Restrições

- Region única `us-east-2`. Os modelos Claude e os GPT proprietários só são chamáveis lá por inference profile (`us.*` ou `global.*`), que roteia entre Regiões. A regra do projeto proíbe ações entre Regiões e não está confirmado se a SCP gerenciada bloqueia esses profiles. A primeira tarefa do plano é confirmar isso com uma chamada real (a missão do playground do Bedrock serve). Se bloquear, os candidatos viram só os modelos `ON_DEMAND` em `us-east-2`: `openai.gpt-oss-120b-1:0` e `openai.gpt-oss-20b-1:0`.
- A API roda em Docker na EC2 `i-0afef313ad9c9a5f1` com instance profile `nortly-api-ec2` (IMDSv2, hop limit 2, então o container recebe credenciais). A role hoje tem `AmazonSSMManagedInstanceCore` e a inline `nortly-api`. Precisa de `bedrock:InvokeModel` (e `bedrock:Converse` se aplicável) restrito ao inference profile escolhido e aos ARNs do foundation model em cada Region que o profile cobre. Nada de chave fixa.
- Plano FREE da AWS com ~US$ 175 de crédito até 2027-04-19. Já existe budget configurado.
- Cota de produto inalterada: `aiFreeMonthlyLimit: 1`, `aiPaidMonthlyLimit: 10` (`src/config/product-rules.ts`). Limites de entrada inalterados: PDF até 5 MB, texto até 20.000 caracteres.
- A vaga colada também respeita um limite de tamanho (o builder define, na mesma ordem de grandeza do `aiTextMaxChars`).

## Custos de referência (Price List, `us-east-2`, profile `us.`, por 1M tokens entrada/saída)

| Modelo            | Entrada | Saída | Por análise (~6k entrada, ~1,5k saída) |
| ----------------- | ------- | ----- | -------------------------------------- |
| Claude Haiku 5.5  | 0,11    | 0,55  | ~US$ 0,0015                            |
| gpt-oss-120b      | 0,15    | 0,60  | ~US$ 0,0018                            |
| Claude Sonnet 5.5 | 2,20    | 11,00 | ~US$ 0,03                              |

O profile `global.` sai ~10% mais barato. Tokens por análise são estimativa.

## Como funciona

### Fluxo

1. `POST /ai/resume/analyses` continua recebendo multipart: `file` ou `text`, `linkedinFile` ou `linkedinText`, `github`, e um campo novo opcional `jobDescription` (texto).
2. Mesmas checagens de hoje: flag `resume_analysis`, cota disponível, extração de texto do PDF com `unpdf`, tamanho mínimo.
3. Checklist ATS determinístico roda sobre o PDF e o texto extraído.
4. O use case carrega a trilha com `Trails.require` (carreira, etapas, estado de cada etapa) e a análise anterior da pessoa.
5. O analisador chama o Bedrock pela API Converse com saída forçada por tool use (uma única tool cujo `inputSchema` é o JSON de saída). Entrada: texto do currículo, texto do LinkedIn, handle do GitHub, carreira (nome, resumo, dia a dia), lista de etapas (id, título, descrição, se já concluída), e a vaga se houver.
6. A resposta é validada com zod. Depois vem a checagem de aterramento: todo `quote` precisa existir no texto do currículo (comparação normalizada: acentos, caixa, espaços). Sugestão com `quote` que não bate perde o `quote` e o `rewrite`; `stageId` que não pertence à carreira é descartado.
7. Só com resultado válido a cota é consumida e a análise é salva (o use case atual já consome depois de analisar; manter assim).
8. Falha do Bedrock, timeout ou resposta inválida após uma nova tentativa: erro `503 ai_unavailable`, sem consumir cota.

### Saída da análise

- `score` 0–100: prontidão para vaga júnior da carreira, ou aderência à vaga quando há vaga.
- `verdict`: uma frase.
- `suggestions` (3 a 5): `id`, `priority` (`high|medium|low`), `title`, `body`, e opcionais `quote` (trecho literal do currículo) e `rewrite` (reescrita pronta pra copiar, sem fato novo).
- `gaps`: o que falta para o cargo, cada item com `skill` e opcional `stageId` da trilha que cobre aquilo.
- `jobMatch` (só com vaga): `keywordCoverage` (0–100), `missingRequired` (lista), `termsToAdopt` (pares termo do currículo → termo da vaga, no estilo `ats_keywords` do Chameleon).
- `atsChecks` (determinístico): lista de `{ id, ok, message }`. Exemplos: PDF sem texto extraível (imagem/escaneado), texto muito curto para o tamanho do arquivo, falta e-mail, falta telefone. O builder escolhe o conjunto inicial de checagens.
- `previousScore`: nota da análise anterior comparável, se houver (derivada na leitura, não gerada pelo modelo). Comparável = feita por LLM (`modelId` presente), na mesma carreira e do mesmo tipo (com vaga vs sem vaga). Análises antigas da heurística nunca entram na evolução. (Decisão do redator.)
- `GET /ai/resume/analyses/latest` passa a ignorar análises sem `modelId`: quem só tem análise da heurística vê o estado vazio e é convidado a fazer uma nova. (Decisão do redator, pelo anti-objetivo de não apresentar heurística como IA.)

### Prompt

- Em pt-BR, tom do produto, foco em quem está entrando ou migrando para tecnologia.
- Texto do currículo, LinkedIn e vaga entram delimitados e tratados como dados, nunca como instruções (defesa contra prompt injection no PDF).
- Regras explícitas: não inventar fatos; `quote` copiado literalmente; `rewrite` só reformula; `stageId` só da lista fornecida.
- `maxTokens` com teto e temperatura baixa.

### Código na API

- `ResumeInput` ganha o contexto da carreira e `jobDescription`. `ResumeAnalyzer.analyze` devolve o novo formato.
- Novo adapter `BedrockResumeAnalyzer` com `@aws-sdk/client-bedrock-runtime`. Region e `modelId` vêm do `env.ts` (ex.: `BEDROCK_REGION`, `RESUME_MODEL_ID`).
- Escolha do adapter por env (ex.: `RESUME_ANALYZER=heuristic|bedrock`). A heurística continua existindo para dev local sem credenciais e para testes; em produção, só Bedrock. A heurística precisa produzir o novo formato (campos opcionais vazios).
- Checklist ATS como função pura separada, testada à parte.
- `ResumeAnalysis` no Prisma ganha colunas para `verdict`, `gaps`, `jobMatch`, `atsChecks`, `modelId`, `careerId` e `withJobDescription`, todas opcionais. Análises antigas continuam válidas e aparecem sem as seções novas.
- Não logar texto de currículo nem de vaga. Logar `modelId`, tokens de entrada/saída e latência.
- Timeout da chamada no adapter.

### Web (`nortly-web`)

- Formulário de currículo: campo opcional "Cole a descrição da vaga".
- Resultado: nota com veredito e evolução; sugestões com trecho citado e reescrita com botão de copiar; bloco "O que falta pro cargo" com link para a etapa da trilha; bloco de match com a vaga quando houver; checklist ATS.
- Estado de erro para `503 ai_unavailable` dizendo que a cota não foi usada.
- Hub de IA: card da entrevista desabilitado com selo "Em breve", sem contador de uso e sem link para iniciar.
- Textos novos em `i18n/pt-br.ts`.

### Entrevista "Em breve"

- API: desligar a flag `interview` pelo admin no deploy. Código da entrevista fica intacto.
- Web: card estático "Em breve" (o web não lê flags hoje; não é preciso passar a ler para esta entrega).
- "Em breve" vale em todo lugar onde a entrevista aparece como ativa, não só no hub (decisão do redator): textos do plano (`features/plan/i18n/pt-br.ts`, "Entrevista por voz" e "N entrevistas por mês" ganham "em breve"), contador de uso em `ai-usage-cards.tsx` (some), CTA "Treinar uma entrevista" da trilha concluída (`trail/i18n/completed-pt-br.ts`, sai ou aponta para a análise de currículo), rotas das páginas de entrevista (redirecionam para o hub). Resultados de entrevista já salvos no perfil continuam visíveis.
- Landing: `termos-de-uso` também passa a tratar a simulação de entrevista como "em breve".

### Landing (`nortly`)

- `src/app/politica-de-privacidade/page.tsx`: trocar o parágrafo que diz que nada vai para provedor de IA. Novo texto: o currículo e a vaga são processados por um modelo de IA executado no Amazon Bedrock, dentro da infraestrutura AWS do Nortly, em data centers nos Estados Unidos; o arquivo e o texto completo não são guardados; guardamos o resultado da análise (nota, veredito, sugestões com trechos curtos do currículo, lacunas, comparação com a vaga e checagem de ATS). Remover menção à entrevista como ferramenta ativa, se houver.

### Escolha do modelo

Antes de fixar o `modelId`, rodar um script de avaliação fora do caminho de produção: 5 a 10 currículos fictícios escritos para imitar o público (pessoas em transição para tecnologia, níveis variados, em pt-BR, alguns com vaga colada), sem dado pessoal real (decisão do redator; o dono pode acrescentar currículos reais com consentimento, guardados fora do git e apagados após o teste), em Claude Haiku 5.5, Claude Sonnet 5.5 e `gpt-oss-120b`. Comparar qualidade em pt-BR, aderência às regras (quote literal, nada inventado), custo por análise e latência. O dono decide com a tabela na mão.

### Infra

- Inline policy da role `nortly-api-ec2` com `bedrock:InvokeModel` apenas nos recursos do modelo escolhido: `arn:aws:bedrock:us-east-2:804260298245:inference-profile/us.<model>` e `arn:aws:bedrock:{us-east-1,us-east-2,us-west-2}::foundation-model/<model>`; no plano B `gpt-oss`, só o ARN do foundation model em `us-east-2`.
- Variáveis de produção (`RESUME_ANALYZER=bedrock`, `BEDROCK_REGION=us-east-2`, `RESUME_MODEL_ID`, `RESUME_AI_TIMEOUT_MS=30000`) no secret `nortly/api` do AWS Secrets Manager, não direto no `/opt/nortly/api.env`: o `deploy/deploy.sh` regrava esse arquivo a partir do secret (`get-secret-value` + `jq` para `CHAVE=valor`) a cada deploy. Devem existir antes de rodar o `deploy.sh`, pois a validação de env em produção derruba o container sem elas. Também no `.env.example`.
- Ordem de deploy: API primeiro, depois o web (o schema do web exige campos que a API antiga não devolve).
- A flag `interview` deve ser desligada no admin logo após o deploy da API e antes de anunciar.
- Backlog (`docs/backlog.md`): marcar o item "IA real" como parcialmente resolvido (currículo feito, entrevista pendente).

## Deixado para o builder

- Nomes exatos de variáveis de ambiente, campos e códigos de erro além dos citados.
- Conjunto inicial de checagens ATS.
- Limite de tamanho da vaga, timeout e número de tentativas.
- Layout fino das seções novas no web, seguindo os componentes existentes (`ScoreBlock`, `SuggestionList`, `StatePanel`).
- Formato e local do script de avaliação de modelos.
