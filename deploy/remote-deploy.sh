#!/usr/bin/env bash
# Roll out the API image already in ECR. Migrate, then seed the catalog once.
set -euo pipefail
umask 077

ROOT=/opt/nortly
cd "$ROOT"

for _ in $(seq 1 60); do
  if [ -f "$ROOT/ready" ]; then
    break
  fi
  echo 'waiting for first-boot setup'
  sleep 10
done
test -f "$ROOT/ready"

REGION=$(cat "$ROOT/region")
export AWS_DEFAULT_REGION="$REGION"
BUCKET=$(aws ssm get-parameter --region "$REGION" --name /nortly-vestibular/config/backup-bucket --query Parameter.Value --output text)

aws s3 cp "s3://${BUCKET}/deploy/docker-compose.yml" "$ROOT/docker-compose.yml"
aws s3 cp "s3://${BUCKET}/deploy/Caddyfile" "$ROOT/Caddyfile"
aws s3 cp "s3://${BUCKET}/deploy/render-env.py" "$ROOT/render-env.py"
aws s3 cp "s3://${BUCKET}/deploy/backup.sh" "$ROOT/backup.sh"
chmod 700 "$ROOT/backup.sh" "$ROOT/render-env.py"

if [ -z "${API_IMAGE:-}" ]; then
  echo 'API_IMAGE is required' >&2
  exit 1
fi

if [ -f "$ROOT/.env" ]; then
  cp "$ROOT/.env" /tmp/nortly.env.prev
fi
if [ -f "$ROOT/api.env" ]; then
  cp "$ROOT/api.env" /tmp/nortly.api.env.prev
fi

restore_previous() {
  local status=$?
  trap - EXIT
  if [ "$status" -ne 0 ] && [ -f /tmp/nortly.env.prev ] && [ -f /tmp/nortly.api.env.prev ]; then
    echo 'deploy failed; restoring the previous release' >&2
    cp /tmp/nortly.env.prev "$ROOT/.env"
    cp /tmp/nortly.api.env.prev "$ROOT/api.env"
    docker compose up -d || true
  fi
  exit "$status"
}
trap restore_previous EXIT

python3 "$ROOT/render-env.py"
grep -E '^(APP_URL|CORS_ORIGIN)=' "$ROOT/api.env"
REGISTRY=${API_IMAGE%%/*}
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$REGISTRY"

echo "pulling ${API_IMAGE}"
docker compose pull api
docker compose up -d postgres minio

for _ in $(seq 1 30); do
  if docker compose exec -T postgres pg_isready -U nortly -d nortly; then
    break
  fi
  sleep 2
done
docker compose exec -T postgres pg_isready -U nortly -d nortly

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DUMP_KEY="postgres/${STAMP}-${GIT_SHA:-manual}.sql.gz"
docker compose exec -T postgres pg_dump -U nortly --no-owner --no-acl nortly \
  | gzip \
  | aws s3 cp - "s3://${BUCKET}/${DUMP_KEY}"
echo "backup s3://${BUCKET}/${DUMP_KEY}"

if [ "${ROLLBACK:-0}" != '1' ]; then
  docker compose run --rm --no-deps api npx prisma migrate deploy
  SEEDED=$(aws ssm get-parameter --region "$REGION" --name /nortly-vestibular/state/catalog-seeded --query Parameter.Value --output text 2>/dev/null || true)
  if [ "$SEEDED" != 'true' ]; then
    docker compose run --rm --no-deps api node dist/database/seed-catalog.js
    aws ssm put-parameter --region "$REGION" --name /nortly-vestibular/state/catalog-seeded --type String --value true --overwrite >/dev/null
    echo 'catalog seeded'
  else
    echo 'catalog already seeded'
  fi
else
  echo 'rollback: skipping migrations and catalog seed'
fi

docker compose up -d --remove-orphans

for _ in $(seq 1 36); do
  if docker compose exec -T api node -e "fetch('http://127.0.0.1:3333/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
    break
  fi
  sleep 5
done
docker compose exec -T api node -e "fetch('http://127.0.0.1:3333/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

API_HOST=$(aws ssm get-parameter --region "$REGION" --name /nortly-vestibular/config/api-host --query Parameter.Value --output text)
for _ in $(seq 1 36); do
  if curl -fsS --resolve "${API_HOST}:443:127.0.0.1" "https://${API_HOST}/health"; then
    echo
    echo "https://${API_HOST}/health ok"
    break
  fi
  sleep 5
done
curl -fsS --resolve "${API_HOST}:443:127.0.0.1" "https://${API_HOST}/health" >/dev/null

cat >/etc/cron.d/nortly-backup <<'EOF'
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
15 4 * * * root /opt/nortly/backup.sh >> /var/log/nortly-backup.log 2>&1
EOF
chmod 644 /etc/cron.d/nortly-backup
echo "deployed ${API_IMAGE}"
