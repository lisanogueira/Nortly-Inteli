#!/usr/bin/env bash
set -euo pipefail

REGION="${AWS_REGION:-us-east-2}"
SECRET_ID="${API_SECRET_ID:-nortly/api}"
ENV_FILE="/opt/nortly/api.env"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

sudo mkdir -p /opt/nortly
aws secretsmanager get-secret-value \
  --region "$REGION" \
  --secret-id "$SECRET_ID" \
  --query SecretString \
  --output text \
  | jq -r 'to_entries[] | "\(.key)=\(.value)"' \
  | sudo tee "$ENV_FILE" >/dev/null
sudo chown "$(id -un)" "$ENV_FILE"
sudo chmod 600 "$ENV_FILE"

cd "$APP_DIR"
git pull --ff-only
cd deploy
docker compose build api
docker compose stop api
docker compose run --rm api npx prisma migrate deploy
docker compose up -d
docker image prune -f
