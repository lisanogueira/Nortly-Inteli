# Deploy na AWS

Este guia sobe o Nortly Vestibular na conta da AWS e, depois disso, cada push na branch `main` publica a API e o site sozinho.

A API roda num servidor pequeno (EC2 Graviton) com Caddy, Postgres e o armazenamento de avatares no mesmo disco. O site fica no Amplify. O GitHub entra na AWS por um papel de curta duração (OIDC): não há chave de acesso da AWS para guardar.

Região: **us-east-1** (N. Virginia). É a mais barata para este desenho e tem todos os serviços usados aqui. Quem acessa do Brasil sente um pouco mais de latência; o custo de us-east-2 seria parecido e não mudaria isso o bastante para valer a complexidade.

## Custo

Preços sob demanda em us-east-1, conferidos em dezembro de 2026. A conta nova está no plano Free: não existe mais o ano grátis antigo de EC2 e RDS. A fatura sai dos cerca de US$ 200 de créditos, até junho de 2027 ou até os créditos acabarem.

| Peça | Por mês |
| --- | --- |
| Servidor `t4g.small` ligado o tempo todo (2 GB de memória) | US$ 12,26 |
| Disco gp3 de 30 GB | US$ 2,40 |
| Cópias do disco (7 snapshots) | cerca de US$ 0,50 a US$ 1,50 |
| Backups no S3, imagens no ECR e tráfego do Amplify | cerca de US$ 0,50 a US$ 2 |
| IP fixo enquanto estiver ligado no servidor | US$ 0 |
| **Total** | **cerca de US$ 16 a US$ 18** |

Seis meses nessa faixa usam cerca de US$ 110. Os créditos cobrem o período e ainda sobra folga, desde que o Bedrock (opcional) não seja usado o tempo todo e o tráfego continue o de um site pequeno. Tráfego de saída além da franquia da AWS custa cerca de US$ 0,09 por GB.

O servidor está no modo de CPU `standard`: ele não compra crédito extra de processador. Se o site ficar lento com muita gente ao mesmo tempo, dá para mudar isso depois; o modo ilimitado cobra US$ 0,04 por hora de vCPU acima da linha de base.

Não desligue o servidor para "economizar". O IP fixo solto passa a custar cerca de US$ 3,60 por mês e o site sai do ar.

### Por que o Postgres fica no mesmo servidor

O outro caminho é um RDS `db.t4g.micro` (o tamanho que o plano Free permite). A instância fica em torno de US$ 12 por mês, mais cerca de US$ 2,30 de disco de 20 GB, além do EC2 que a API continua precisando. O total sobe para cerca de US$ 30 por mês: os US$ 200 durariam pouco além de junho de 2027, sem folga para tráfego ou Bedrock.

O RDS guarda o banco se o servidor for trocado e tem restauração por ponto no tempo. Aqui o banco é novo e pequeno, então o mesmo disco basta, com duas cópias automáticas:

- todo deploy e todo dia às 04:15 UTC, um `pg_dump` comprimido vai para o S3 e expira em 14 dias;
- todo dia um snapshot do disco fica guardado; ficam os 7 mais novos. Esse snapshot também leva os avatares.

Não há NAT gateway nem balanceador de carga. Os dois custam dezenas de dólares por mês parados.

`t4g.micro` (1 GB, cerca de US$ 6 a menos) cabe no parâmetro `InstanceType`, mas Postgres, API e avatares juntos passam fácil de 1 GB. O padrão é `t4g.small`.

## O que acontece em cada push

1. O GitHub roda os testes que não precisam de banco externo: na API, tipos, lint, formato, estrutura, testes de unidade e build; no web, `npm run check`. A integração (`npm run test:int`) continua local, porque sobe Postgres por Docker.
2. A imagem da API é construída para a arquitetura do servidor e enviada ao ECR.
3. O servidor baixa a imagem, grava um backup, aplica `prisma migrate deploy`, sobe os containers e confere `https://<api>/health`.
4. O web, já compilado com `VITE_API_URL=/api`, é publicado no Amplify.

O navegador só fala com o Amplify. O Amplify encaminha `/api/...` para a API e tira o prefixo `/api`, igual ao Vite no seu computador. O cookie de sessão fica no domínio do site (`SameSite=Lax`) e o refresh usa o caminho `/api/auth`. Por isso o login funciona antes de existir DNS próprio.

Na primeira publicação bem-sucedida o servidor roda `node dist/database/seed-catalog.js` uma vez e grava o parâmetro `/nortly-vestibular/state/catalog-seeded`. As próximas publicações não semeiam de novo. Esse comando só acrescenta o catálogo (`skipDuplicates`). Ele não apaga contas.

Nunca rode `npm run db:seed` nem `docker compose down -v` em produção. Os dois apagam contas.

## Passos manuais, nesta ordem

Faça isto uma vez. O arquivo da stack está em `deploy/cloudformation.yml` (no PR ou, depois do merge, na `main`).

### 1. Subir a infraestrutura

1. Entre na conta AWS e abra o [CloudShell](https://us-east-1.console.aws.amazon.com/cloudshell/home?region=us-east-1). Confira se o canto superior está em **N. Virginia (us-east-1)**.
2. No menu **Actions**, escolha **Upload file** e envie `deploy/cloudformation.yml`. Ele cai na pasta home do CloudShell.
3. Cole o comando abaixo. Troque o e-mail se quiser o aviso de gasto; se não quiser, apague a linha `AlertEmail=...`. O repositório padrão já é `lisanogueira/Nortly-Inteli`. Se o nome for outro, mude `GitHubRepository`.

```bash
aws cloudformation deploy \
  --region us-east-1 \
  --stack-name nortly-vestibular \
  --template-file cloudformation.yml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
      GitHubRepository=lisanogueira/Nortly-Inteli \
      AlertEmail=voce@exemplo.com \
  --tags Project=nortly-vestibular
```

Não mude o nome da stack. Os scripts procuram os parâmetros `/nortly-vestibular/...`.

O workflow do GitHub não altera esta stack. Ele só lê os parâmetros que ela gravou, entre eles `app-url` e `cors-origins`, e na publicação seguinte regrava o ambiente da API com esses valores. Quando `cloudformation.yml` mudar, rode o mesmo `aws cloudformation deploy` de novo.

A AMI ARM está fixa (`ami-0a4f5cb3e01fbae04`). Não troque `ArmAmi` pelo parâmetro SSM da "última Amazon Linux": cada update da stack passaria a trocar o servidor e apagaria o disco do Postgres e dos avatares. O parâmetro `GitHubOidcSubject` é o subject imutável deste repositório (`repo:lisanogueira@119270950/Nortly-Inteli@1496716522:ref:refs/heads/main`). O papel também aceita `repo:owner/nome:ref:refs/heads/main`.

O comando leva uns 10 minutos. No fim, a seção **Outputs** mostra:

- `SiteUrl`: o site (ainda vazio até o primeiro deploy)
- `ApiUrl`: a API em HTTPS, no formato `https://1-2-3-4.sslip.io`
- `ElasticIp`: o IP fixo
- `DeployRoleArn`: o papel que o GitHub vai assumir
- `GitHubSetup`: os dois comandos `gh` equivalentes ao passo 2

Se você passou um e-mail, a AWS manda uma mensagem **AWS Budgets**. Abra e confirme, senão o aviso de US$ 25 não chega. O teto de US$ 25 é um alarme, não um bloqueio.

### 2. Variável no GitHub

No repositório: **Settings → Secrets and variables → Actions → aba Variables** (não a aba Secrets).

Crie:

| Nome | Valor |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | o output `DeployRoleArn` |
| `AWS_REGION` | `us-east-1` |

Não crie `AWS_ACCESS_KEY_ID` nem `AWS_SECRET_ACCESS_KEY`. Não cole `JWT_SECRET` nem senha de banco: o servidor gera os dois na primeira inicialização e guarda no Parameter Store (`/nortly-vestibular/api/secrets`).

`VITE_API_URL` fica sem valor. O build usa `/api`.

No computador, na pasta do repositório, os mesmos valores são o output `GitHubSetup`:

```bash
gh variable set AWS_DEPLOY_ROLE_ARN --body "arn:aws:iam::123456789012:role/nortly-vestibular-deploy"
gh variable set AWS_REGION --body "us-east-1"
```

### 3. Publicar

Se a variável já existir quando o PR entrar na `main`, o merge publica sozinho.

Se a `main` já tinha sido atualizada antes da variável, o workflow só roda os testes e pula o deploy. Aí: **Actions → Deploy → Run workflow**, deixe o campo do SHA vazio e confirme.

A primeira vez demora mais: a imagem da API é compilada para ARM e o Caddy pede o certificado. Quando o job **deploy-api** ficar verde, abra https://nortly.com.br (depois do DNS abaixo), crie uma conta e confira se as trilhas aparecem. No log deve existir a linha `catalog seeded` e `web files updated`.

O site e a API saem do mesmo servidor. O Caddy pede certificado para `api.nortly.com.br`, `nortly.com.br` e `www.nortly.com.br` (Let's Encrypt e, se esse recusar, ZeroSSL). Os certificados ficam em `/opt/nortly/caddy-data` no disco da instância, então um redeploy não apaga. O web chama `https://api.nortly.com.br`. O Amplify não entra mais no deploy.

## DNS de nortly.com.br

A zona Route 53 `Z068758813QBLUNTG6MF2` ainda manda a raiz e o `www` para o CloudFront `d308ev7lv60zcg.cloudfront.net` (Amplify em outra conta). O papel do GitHub não altera o Route 53. Troque estes dois registros para o IP fixo `44.208.234.43` (não mexa no `api`, se ele já aponta para esse IP):

| Nome | Tipo | Valor |
| --- | --- | --- |
| `nortly.com.br` | A | `44.208.234.43` |
| `www.nortly.com.br` | A | `44.208.234.43` |

Apague o alias para `d308ev7lv60zcg.cloudfront.net` nesses dois nomes. Não redirecione `www` para a raiz: os dois servem o site. Quando o DNS responder nesse IP, o Caddy emite os certificados sozinho (pode levar alguns minutos; se não sair, no servidor: `cd /opt/nortly && docker compose restart caddy`).

## Domínios próprios

Quando o DNS de `heloisanogueira.com` estiver na Hostinger, a troca é configuração mais dois registros. O navegador continua usando `/api` no domínio do site; não precisa mudar código.

Faça nesta ordem, senão o certificado falha e o deploy volta para o nome antigo.

1. No Amplify: app **nortly-vestibular** → **Hosting** → **Custom domains** → **Add domain**. Domínio `heloisanogueira.com`, subdomínio `virada`, branch `main`. O Amplify mostra os CNAMEs exatos (validação do certificado e o subdomínio). Copie os destinos; não invente.
2. Na Hostinger, na zona `heloisanogueira.com`, crie os CNAMEs que o Amplify mostrou. O nome do site costuma ser `virada`. O destino é o hostname que o Amplify indicar.
3. Ainda na Hostinger, crie o registro da API. O nome é `api.virada`. Duas formas válidas:
   - **CNAME** para o hostname sslip.io (o `ApiUrl` sem `https://`), por exemplo `1-2-3-4.sslip.io`;
   - **A** para o `ElasticIp`. Um CNAME não pode apontar para um IP nu; por isso o alvo do CNAME é o sslip.io, não o número.
4. Espere o DNS responder. `api.virada.heloisanogueira.com` precisa cair no IP fixo antes do passo seguinte.
5. No CloudShell, com o mesmo `cloudformation.yml` enviado de novo se você fechou a aba:

```bash
aws cloudformation deploy \
  --region us-east-1 \
  --stack-name nortly-vestibular \
  --template-file cloudformation.yml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
      CustomApiHost=api.virada.heloisanogueira.com \
      CustomWebOrigin=https://virada.heloisanogueira.com
```

Parâmetros que você não repetir ficam como estavam (repositório, tipo de servidor, e-mail).

6. **Actions → Deploy → Run workflow** com o SHA vazio. O Caddy pede o certificado do host da API. O site público deste deploy é o Caddy em `nortly.com.br`, não o Amplify.

O endereço antigo do Amplify (`*.amplifyapp.com`) continua no CORS. Dá para usar os dois enquanto o domínio propaga. Quem já estava logado pode precisar entrar de novo.

## Bedrock (opcional)

Sem nada disso, o Writing Lab usa a revisão heurística, que não gera cobrança. A API sobe assim de propósito.

Para ligar o modelo, primeiro habilite o modelo no console do Bedrock em **us-east-1**. No plano Free, prefira um id da própria região, por exemplo `amazon.nova-micro-v1:0`. Perfis `us.anthropic.*` são entre regiões e o plano Free pode recusar. A cobrança é por uso, sem mensalidade.

No CloudShell:

```bash
aws ssm put-parameter \
  --region us-east-1 \
  --name /nortly-vestibular/api/overrides \
  --type SecureString \
  --overwrite \
  --value $'RESUME_ANALYZER=bedrock\nRESUME_MODEL_ID=amazon.nova-micro-v1:0'
```

Rode o workflow de novo. Para desligar, grave de volta só `# KEY=VALUE` nesse parâmetro e publique outra vez.

O parâmetro de overrides também aceita outras chaves da API (`GOOGLE_CLIENT_ID`, e assim por diante), uma por linha, sem aspas. Ele não troca a senha do Postgres.

## Voltar atrás

A imagem de cada commit fica no ECR com a tag igual ao SHA. As 8 mais recentes são mantidas.

1. No GitHub, copie o SHA completo do commit que estava no ar. A tag da imagem é esse SHA de 40 caracteres.
2. **Actions → Deploy → Run workflow**.
3. No campo **image_tag**, cole o SHA e confirme.

Esse caminho não roda migração e não republica o web. O web volta atrás com um `git revert` (ou outro commit) na `main`.

Se a migração nova for incompatível com o código antigo, o container pode não ficar saudável. O log do deploy mostra a chave `backup s3://.../postgres/<data>-<sha>.sql.gz`, gravada antes da migração. Restaurar esse arquivo devolve o banco àquele instante e apaga o que foi gravado depois (contas novas inclusive).

No console: **Systems Manager → Session Manager → Start session** na instância `nortly-vestibular`. No servidor:

```bash
cd /opt/nortly
aws s3 cp s3://NOME-DO-BUCKET/postgres/ARQUIVO.sql.gz - \
  | gzip -dc \
  | docker compose exec -T postgres psql -U nortly -d nortly
```

O nome do bucket é o output `BackupBucket`.

Os snapshots do disco estão em **EC2 → Snapshots**, com a tag `Project=nortly-vestibular`. Eles servem para recuperar o disco inteiro, avatares inclusive. O `pg_dump` não contém arquivos.

## Se algo falhar

- O job **Deploy** ficou cinza (skipped): a variável `AWS_DEPLOY_ROLE_ARN` não está na aba **Variables**, ou não está na `main`.
- `Could not assume role with OIDC` / `Not authorized to perform sts:AssumeRoleWithWebIdentity`: o papel confia no público `sts.amazonaws.com` e no subject da `main`, nas duas formas (`repo:owner/nome:...` e `repo:owner@id/nome@id:...`, o parâmetro `GitHubOidcSubject`). O IAM não avalia `job_workflow_ref`. Se a stack está antiga, rode de novo o `aws cloudformation deploy`. O push na `main` não atualiza a stack.
- `401 Unauthorized` ao enviar a imagem para o ECR: o job precisa do login `aws-actions/amazon-ecr-login` depois de assumir o papel. Isso já está no workflow; atualize a `main` e rode o Deploy de novo.
- O log completo do script no servidor fica em `s3://<backup>/deploy/ssm-logs/<command-id>/` (as últimas 150 linhas também saem no job). O papel do GitHub já lê `deploy/*`. Quem grava é a instância, e isso só passa a funcionar depois de um `aws cloudformation deploy` que lhe dê `s3:PutObject` em `deploy/ssm-logs/*`. Sem esse update o Deploy continua; o job mostra o log curto do SSM.
- A stack reclama que o provedor OIDC já existe: a conta já tem o provedor do GitHub. Apague o recurso `GitHubOidc` de uma cópia do template, troque o `Principal.Federated` do `DeployRole` pelo ARN do provedor existente e rode o `deploy` de novo. Numa conta nova isso não acontece.
- A instância não aparece no Session Manager: espere o fim do user-data (alguns minutos) e leia `/var/log/nortly-bootstrap.log` quando a sessão abrir.
- `https://<ip>.sslip.io/health` não abre: as portas 80 e 443 precisam estar abertas (a stack faz isso) e o nome sslip.io precisa resolver para o IP fixo. Rode o workflow outra vez; o Caddy tenta o certificado de novo.
- Login não gruda: o site tem de chamar `/api` no mesmo domínio. Não defina `VITE_API_URL` com o endereço da API, a menos que você também mude o cookie (abaixo).
- Memória: no servidor, `docker stats`. Se a API reiniciar sem parar, o `t4g.small` é o maior tipo barato deste plano; não suba para `t4g.medium`, o plano Free pode recusar.

Chamar a API direto no IP, em vez de passar pelo Amplify, permite mentir o cabeçalho `X-Forwarded-For` só para o limite de taxa. O login continua valendo pelo cookie. O site oficial não faz isso: ele passa pelo Amplify, e o limite enxerga o visitante.

### Chamar a API direto (não é o caminho padrão)

Se um dia o web precisar falar com `https://api.virada.heloisanogueira.com` sem o proxy:

1. Variável `VITE_API_URL` = essa URL, e um push na `main`.
2. No overrides: `AUTH_REFRESH_COOKIE_PATH=/auth` e `TRUSTED_PROXY_HOPS=1`.
3. Rode o workflow.

O proxy `/api` pode continuar existindo. O caminho padrão deste guia não usa este modo.

## Apagar

Apagar a stack apaga o servidor e o disco. Contas e avatares somem, fora o que estiver no S3 e nos snapshots. Faça um backup antes se ainda precisar dos dados.

```bash
aws cloudformation delete-stack --region us-east-1 --stack-name nortly-vestibular
```

O bucket de backup e o repositório ECR ficam de propósito (`DeletionPolicy: Retain`). Os segredos também, porque nasceram no servidor e não na stack. Para parar de pagar o que restar:

```bash
aws s3 rm s3://NOME-DO-BUCKET --recursive
aws s3 rb s3://NOME-DO-BUCKET
aws ecr delete-repository --region us-east-1 --repository-name nortly-vestibular-api --force
aws ssm delete-parameter --region us-east-1 --name /nortly-vestibular/api/secrets
aws ssm delete-parameter --region us-east-1 --name /nortly-vestibular/api/overrides
aws ssm delete-parameter --region us-east-1 --name /nortly-vestibular/state/catalog-seeded
```

Apague também os snapshots com a tag `Project=nortly-vestibular` na console do EC2.
