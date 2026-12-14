#!/usr/bin/env bash
# Roda na EC2, chamado pelo GitHub Actions via SSM: deploy.sh <imagem-com-tag>
# Gera os arquivos de ambiente a partir do SSM Parameter Store, aplica as migrações,
# atualiza o catálogo (sem apagar contas) e sobe a nova versão.
set -euo pipefail

IMAGE="${1:?uso: deploy.sh <imagem>}"
REGION="$(cat /opt/nortly/region)"
PREFIX="/nortly"
APP_DIR="/opt/nortly/app"
ENV_FILE="/opt/nortly/api.env"
COMPOSE_ENV="/opt/nortly/compose.env"  # variáveis do compose (não secretas)

param() {
  aws ssm get-parameter --region "$REGION" --name "$PREFIX/$1" --with-decryption \
    --query Parameter.Value --output text
}

umask 077
# Variáveis da API: tudo que está em /nortly/env/* vira KEY=valor.
aws ssm get-parameters-by-path --region "$REGION" --path "$PREFIX/env/" --with-decryption \
  --query 'Parameters[].[Name,Value]' --output text \
  | awk -F'\t' '{ n=$1; sub(".*/", "", n); print n "=" $2 }' > "$ENV_FILE.tmp"
PG_PASSWORD="$(param secrets/POSTGRES_PASSWORD)"
{
  echo "JWT_SECRET=$(param secrets/JWT_SECRET)"
  echo "ADMIN_MFA_ENCRYPTION_KEY=$(param secrets/ADMIN_MFA_ENCRYPTION_KEY)"
  echo "DATABASE_URL=postgres://nortly:${PG_PASSWORD}@postgres:5432/nortly"
} >> "$ENV_FILE.tmp"
mv "$ENV_FILE.tmp" "$ENV_FILE"

cat > "$COMPOSE_ENV" <<ENV
API_IMAGE=$IMAGE
AWS_REGION=$REGION
API_DOMAIN=$(param config/API_DOMAIN)
ENV
printf 'POSTGRES_PASSWORD=%s\n' "$PG_PASSWORD" > /opt/nortly/postgres.env

REGISTRY="${IMAGE%%/*}"
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$REGISTRY" >/dev/null

cd "$APP_DIR"
dc() { docker compose --env-file "$COMPOSE_ENV" -p nortly "$@"; }
dc pull api
dc up -d postgres
dc run --rm --no-deps api npx prisma migrate deploy
dc run --rm --no-deps api node dist/database/seed-catalog.js
dc run --rm --no-deps api node dist/database/seed-refresh-texts.js
dc up -d --remove-orphans

for i in $(seq 1 30); do
  if dc exec -T api node -e "fetch('http://127.0.0.1:3333/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
    echo "API no ar com $IMAGE"
    docker image prune -af --filter "until=72h" >/dev/null || true
    exit 0
  fi
  sleep 2
done
echo "A API não respondeu /health/ready depois do deploy" >&2
dc logs --tail 80 api >&2
exit 1
