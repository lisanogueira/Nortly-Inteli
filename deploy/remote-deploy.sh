#!/usr/bin/env bash
# Roll out the API image already in ECR. Migrate, then seed the catalog once.
set -Eeuo pipefail
umask 077
trap 'echo "remote-deploy failed at line $LINENO: $BASH_COMMAND (exit $?)" >&2' ERR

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

if [ -f "$ROOT/Caddyfile" ]; then
  cp "$ROOT/Caddyfile" /tmp/nortly.Caddyfile.prev
fi
if [ -f "$ROOT/docker-compose.yml" ]; then
  cp "$ROOT/docker-compose.yml" /tmp/nortly.compose.prev
fi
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
  trap - EXIT ERR
  if [ "$status" -ne 0 ] && [ -f /tmp/nortly.env.prev ] && [ -f /tmp/nortly.api.env.prev ]; then
    echo 'deploy failed; restoring the previous release' >&2
    cp /tmp/nortly.env.prev "$ROOT/.env"
    cp /tmp/nortly.api.env.prev "$ROOT/api.env"
    if [ -f /tmp/nortly.Caddyfile.prev ]; then
      cp /tmp/nortly.Caddyfile.prev "$ROOT/Caddyfile"
    fi
    if [ -f /tmp/nortly.compose.prev ]; then
      cp /tmp/nortly.compose.prev "$ROOT/docker-compose.yml"
    fi
    docker compose up -d --quiet-pull || true
  fi
  exit "$status"
}
trap restore_previous EXIT

python3 "$ROOT/render-env.py"
grep -E '^(APP_URL|CORS_ORIGIN)=' "$ROOT/api.env" || echo 'warning: APP_URL or CORS_ORIGIN missing from api.env' >&2
REGISTRY=${API_IMAGE%%/*}
export DOCKER_CLI_HINTS=false
login_status=0
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$REGISTRY" || login_status=$?
if [ "$login_status" -ne 0 ]; then
  echo "docker login failed (exit ${login_status})" >&2
  exit "$login_status"
fi

echo "pulling ${API_IMAGE}"
docker compose pull -q api
docker compose up -d --quiet-pull postgres minio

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
  docker compose run --rm --quiet-pull --no-deps api npx prisma migrate deploy
  SEEDED=$(aws ssm get-parameter --region "$REGION" --name /nortly-vestibular/state/catalog-seeded --query Parameter.Value --output text 2>/dev/null || true)
  if [ "$SEEDED" != 'true' ]; then
    docker compose run --rm --quiet-pull --no-deps api node dist/database/seed-catalog.js
    aws ssm put-parameter --region "$REGION" --name /nortly-vestibular/state/catalog-seeded --type String --value true --overwrite >/dev/null
    echo 'catalog seeded'
  else
    echo 'catalog already seeded'
  fi
else
  echo 'rollback: skipping migrations and catalog seed'
fi

if aws s3 cp "s3://${BUCKET}/deploy/web/site.zip" /tmp/site.zip; then
  python3 - <<'PY'
import shutil
import zipfile
from pathlib import Path

dest = Path("/opt/nortly/web")
staging = Path("/tmp/web-new")
shutil.rmtree(staging, ignore_errors=True)
staging.mkdir()
with zipfile.ZipFile("/tmp/site.zip") as bundle:
    bundle.extractall(staging)
dest.mkdir(parents=True, exist_ok=True)
for child in dest.iterdir():
    if child.is_dir():
        shutil.rmtree(child)
    else:
        child.unlink()
for child in staging.iterdir():
    shutil.move(str(child), dest / child.name)
PY
  chmod -R a+rX /opt/nortly/web
  echo "web files updated"
else
  echo "no web bundle at deploy/web/site.zip" >&2
fi

mkdir -p /opt/nortly/caddy-data /opt/nortly/caddy-config
if [ -z "$(ls -A /opt/nortly/caddy-data 2>/dev/null || true)" ]; then
  vol=$(docker volume ls -q | grep '_caddy_data$' | head -n 1 || true)
  if [ -n "$vol" ]; then
    echo "copying certificates from volume ${vol}"
    docker run --rm -v "${vol}:/from:ro" -v /opt/nortly/caddy-data:/to caddy:2.10-alpine \
      sh -c 'cp -a /from/. /to/' || echo 'certificate copy failed' >&2
  fi
fi
echo "--- certificates before reload ---"
find /opt/nortly/caddy-data -type f -name '*.crt' 2>/dev/null | head -n 40 || true
set -a
# shellcheck disable=SC1091
. /opt/nortly/.env
set +a
docker run --rm -e API_HOST -v /opt/nortly/Caddyfile:/etc/caddy/Caddyfile:ro caddy:2.10-alpine \
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker compose up -d --quiet-pull --remove-orphans

api_ok=0
for _ in $(seq 1 36); do
  if docker compose exec -T api node -e "fetch('http://127.0.0.1:3333/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
    api_ok=1
    break
  fi
  sleep 5
done
test "$api_ok" = 1

https_ok=0
for _ in $(seq 1 36); do
  if curl -fsS --resolve api.nortly.com.br:443:127.0.0.1 https://api.nortly.com.br/health >/dev/null \
    && curl -fsS --resolve nortly.com.br:443:127.0.0.1 https://nortly.com.br/ >/dev/null \
    && curl -fsS --resolve www.nortly.com.br:443:127.0.0.1 https://www.nortly.com.br/ >/dev/null; then
    echo "tls ok for api.nortly.com.br, nortly.com.br and www.nortly.com.br"
    https_ok=1
    break
  fi
  sleep 5
done
if [ "$https_ok" != 1 ]; then
  echo "--- caddy errors ---" >&2
  docker compose logs --tail 120 caddy 2>&1 | grep -Ei 'error|acme|certificate|rate|obtain|challenge|zerossl' >&2 || true
  echo 'tls not ready for api, apex and www' >&2
  exit 1
fi

mkdir -p /etc/cron.d
cat >/etc/cron.d/nortly-backup <<'EOF'
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
15 4 * * * root /opt/nortly/backup.sh >> /var/log/nortly-backup.log 2>&1
EOF
chmod 644 /etc/cron.d/nortly-backup
if ! systemctl enable --now crond >/dev/null 2>&1; then
  dnf install -y cronie >/dev/null && systemctl enable --now crond >/dev/null 2>&1 \
    || echo 'daily backup cron file written but crond is not running' >&2
fi
echo "deployed ${API_IMAGE}"
