# Nortly na AWS: deploy automático a cada push

## Como fica

```
GitHub (main) ──push──┬─► Amplify ──────────────► nortly.heloisanogueira.com   (web, React/Vite)
                      │
                      └─► GitHub Actions
                           1. CI: lint, tipos, unitários e integração
                           2. imagem ARM ──► ECR
                           3. OIDC + SSM ──► EC2 t4g.small ──► api.nortly.heloisanogueira.com
                                             ├─ Caddy (HTTPS automático, Let's Encrypt)
                                             ├─ API NestJS (papel IAM: S3, Bedrock, SSM, logs)
                                             └─ Postgres 17 (backup diário no S3, 30 dias)
heloisanogueira.com/nortly ──301──► nortly.heloisanogueira.com
```

- **Sem chave da AWS no GitHub**: o Actions assume um papel por OIDC, que só aceita a branch `main` deste repositório.
- **Sem SSH**: a porta 22 fica fechada. O deploy e o acesso ao terminal passam pelo Systems Manager (Session Manager).
- **Segredos** (`JWT_SECRET`, `ADMIN_MFA_ENCRYPTION_KEY` e a senha do Postgres) são gerados pela própria instância no primeiro boot e ficam como SecureString em `/nortly/secrets/*` no Parameter Store. Não ficam no repositório nem no template.
- A configuração que não é secreta fica em `/nortly/env/*`. Para mudar uma variável da API, edite o parâmetro e rode o workflow de novo.
- Cada deploy roda `prisma migrate deploy`, cadastra o catálogo que faltar e atualiza os textos das tarefas. Contas e progresso não são apagados.

Arquivos: `infra/aws/nortly.yaml` (CloudFormation), `.github/workflows/ci.yml` e `deploy-api.yml`, `api/deploy/` (compose, Caddyfile, deploy.sh e backup.sh) e `amplify.yml` na raiz.

## Custo estimado (us-east-1)

| Item | US$/mês |
| --- | --- |
| EC2 t4g.small (2 GB, ARM) | 12,30 |
| IPv4 público (IP elástico) | 3,65 |
| EBS gp3 20 GB | 1,60 |
| Amplify (build e tráfego de um app pequeno) | 0 a 1 |
| ECR, S3, CloudWatch Logs, Parameter Store | < 1 |
| Bedrock (Claude Haiku 4.5, por uso, máx. 10 revisões/dia por aluno) | conforme o uso |
| **Total fixo** | **cerca de 18** |

Com os US$ 200 de crédito, isso dá uns 10 meses. Com `InstanceType=t4g.micro` (1 GB e swap) cai para uns US$ 12, mas fica apertado. O Budget da stack manda e-mail aos 50% e aos 80% do gasto real e quando a previsão passa de 100% de US$ 25.

> **Créditos:** só contas criadas depois de 15/07/2025 têm o crédito novo. No *plano Free* a conta é fechada depois de 6 meses. Para manter o site no ar, mude para o *plano pago*: os créditos continuam valendo, por até 12 meses desde o cadastro.

## Passo a passo (uma vez)

### 1. Bedrock
No console da AWS, em us-east-1: **Bedrock > Model catalog > Claude Haiku 4.5**, abra no playground e mande um prompt. A Anthropic pede um formulário de caso de uso na primeira vez, e esse teste também conta como atividade do crédito. Se a Anthropic não liberar no seu plano, use o Amazon Nova: rode a stack com `BedrockModelId=us.amazon.nova-pro-v1:0`.

### 2. Criar a stack (CloudShell, região us-east-1)

```bash
curl -fsSLO https://raw.githubusercontent.com/lisanogueira/nortly-inteli/main/infra/aws/nortly.yaml
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64 \
  --query Parameter.Value --output text)
aws cloudformation deploy --stack-name nortly --template-file nortly.yaml --capabilities CAPABILITY_IAM \
  --parameter-overrides AmiId=$AMI BudgetEmail=SEU_EMAIL
aws cloudformation describe-stacks --stack-name nortly --query 'Stacks[0].Outputs' --output table
```

- Se a conta já tiver o provedor OIDC do GitHub, acrescente `CreateGitHubOidcProvider=false`.
- Mantenha o nome `nortly`: o workflow e os parâmetros `/nortly/*` usam esse nome.
- O AMI fica fixo de propósito. Atualizar a stack depois não recria a instância (onde está o banco). Para trocar o AMI, faça um backup antes.

### 3. DNS
No DNS de heloisanogueira.com, crie um registro **A** `api.nortly` apontando para o `ApiPublicIp`. O Caddy emite o certificado sozinho assim que o nome resolver.

### 4. GitHub
Em **Settings > Secrets and variables > Actions > Variables** (variáveis, não segredos), crie:
- `AWS_REGION` = `us-east-1`
- `AWS_DEPLOY_ROLE_ARN` = o `DeployRoleArn` da saída da stack

Depois, em **Actions > Deploy da API > Run workflow**, rode a primeira vez. Dali em diante, todo push na `main` que mexer em `api/` publica sozinho.

### 5. Amplify (web)
**Amplify > Create new app > GitHub**, escolha `lisanogueira/nortly-inteli`, branch `main`, marque **My app is a monorepo** e coloque `web` como pasta. Ele lê o `amplify.yml` da raiz.
- Variável de ambiente: `VITE_API_URL` = `https://api.nortly.heloisanogueira.com`
- **Rewrites and redirects**, regra de SPA: origem `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>`, destino `/index.html`, tipo `200 (Rewrite)`
- **Custom domains**: `nortly.heloisanogueira.com`. Crie no DNS os registros CNAME que o Amplify mostrar.

Todo push na `main` gera build e publicação do web.

### 6. heloisanogueira.com/nortly
No host do site pessoal, crie um redirect 301 de `/nortly` e `/nortly/*` para `https://nortly.heloisanogueira.com`. No Amplify, isso é uma regra em *Rewrites and redirects* do app do site; no CloudFront, uma CloudFront Function.

## Operação

- **Logs**: CloudWatch Logs, grupo `/nortly/api`, guardados por 14 dias.
- **Terminal na EC2**: EC2 > instância `nortly-api` > Connect > Session Manager. Os arquivos ficam em `/opt/nortly/app`.
- **Status**: `cd /opt/nortly/app && sudo docker compose --env-file /opt/nortly/compose.env -p nortly ps`
- **Backup manual**: `sudo /opt/nortly/app/backup.sh`. Os backups ficam em `s3://<OpsBucketName>/backups/`.
- **Restaurar um backup**:
  ```bash
  aws s3 cp s3://<OpsBucketName>/backups/<arquivo>.dump /tmp/b.dump
  cd /opt/nortly/app && sudo docker compose --env-file /opt/nortly/compose.env -p nortly exec -T postgres \
    pg_restore -U nortly -d nortly --clean --if-exists < /tmp/b.dump
  ```
- **Voltar uma versão**: na EC2, rode `sudo /opt/nortly/app/deploy.sh <EcrRepositoryUri>:<sha-antigo>` (o ECR guarda as 10 últimas imagens). Ou faça `git revert` na `main` e deixe o deploy automático publicar.
- **Mudar uma variável da API**: edite em Systems Manager > Parameter Store > `/nortly/env/...` e rode o deploy de novo.
