#!/usr/bin/env bash
set -euo pipefail
cd /opt/nortly
echo "--- ps ---"
docker compose ps
echo "--- api host ---"
grep '^API_HOST=' .env || true
echo "--- mounts ---"
cid=$(docker compose ps -q caddy || true)
echo "cid=$cid"
if [ -n "$cid" ]; then
  docker inspect "$cid" --format '{{range .Mounts}}{{.Type}} {{.Name}} {{.Source}} -> {{.Destination}}{{println}}{{end}}'
fi
echo "--- cert files ---"
docker compose exec -T caddy sh -c 'find /data -type f | head -n 80' || true
echo "--- caddy logs ---"
docker compose logs --tail 200 caddy
