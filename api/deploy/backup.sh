#!/usr/bin/env bash
# Backup diário do Postgres para o S3 (o bucket apaga cópias com mais de 30 dias).
set -euo pipefail
REGION="$(cat /opt/nortly/region)"
BUCKET="$(aws ssm get-parameter --region "$REGION" --name /nortly/config/OPS_BUCKET --query Parameter.Value --output text)"
STAMP="$(date -u +%Y-%m-%dT%H%M%SZ)"
docker compose --env-file /opt/nortly/compose.env -p nortly -f /opt/nortly/app/docker-compose.yml \
  exec -T postgres pg_dump -U nortly -d nortly --format=custom \
  | aws s3 cp - "s3://$BUCKET/backups/nortly-$STAMP.dump" --region "$REGION" --only-show-errors
echo "Backup enviado: s3://$BUCKET/backups/nortly-$STAMP.dump"
