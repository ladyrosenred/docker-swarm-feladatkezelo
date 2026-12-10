#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
set -euo pipefail
: "${DOCKERHUB_USER:?Állítsd be: export DOCKERHUB_USER=...}"
cd "$(dirname "$0")/../.."
TITLE="perzisztencia-$(date +%s)"

wait_for_title() {
  for i in $(seq 1 40); do
    if curl -fsS http://127.0.0.1/api/tasks 2>/dev/null | grep -q "$TITLE"; then
      echo "  OK: a(z) '$TITLE' feladat megvan"; return 0
    fi
    sleep 3
  done
  echo "  HIBA: a feladat nem található"; return 1
}

echo "# T4 – Perzisztencia ($(date -Is))"
curl -fsS -X POST http://127.0.0.1/api/tasks -H 'Content-Type: application/json' -d "{\"title\":\"$TITLE\"}"; echo
docker volume ls --filter name=projekt_db-data

echo "## 1) Az adatbázis-konténer újralétrehozása"
docker service update --force --detach=false projekt_db
docker service ps projekt_db
wait_for_title

echo "## 2) A teljes stack eltávolítása és újratelepítése (a volume megmarad)"
docker stack rm projekt
while docker network ls --format '{{.Name}}' | grep -q '^projekt_'; do sleep 2; done
docker volume ls --filter name=projekt_db-data
./scripts/deploy.sh
wait_for_title
