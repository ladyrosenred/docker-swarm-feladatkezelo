#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
# A laptopon (Docker Desktop), Git Bashből, a repó gyökeréből futtatandó.
# Helyben buildel, egynode-os Swarmon telepíti a stacket, és végigpróbálja az API-t.
set -euo pipefail
cd "$(dirname "$0")/.."
export DOCKERHUB_USER=local
export HTTP_PORT=8080
export HTTPS_PORT=8443
export SITE_ADDRESS=http://localhost
BASE="http://localhost:$HTTP_PORT"

docker build -t local/feladatkezelo-api:1.0.0 api
docker build -t local/feladatkezelo-web:1.0.0 web

if [ "$(docker info --format '{{.Swarm.LocalNodeState}}')" != "active" ]; then
  docker swarm init
fi
./scripts/create-secret.sh
./scripts/deploy.sh

echo "Várakozás, amíg az API válaszol…"
for i in $(seq 1 40); do
  curl -fsS "$BASE/api/tasks" >/dev/null 2>&1 && break
  sleep 3
done
curl -fsS "$BASE/healthz"
curl -fsS -X POST "$BASE/api/tasks" -H 'Content-Type: application/json' -d '{"title":"Helyi teszt"}'; echo
curl -fsS "$BASE/api/tasks"; echo
docker stack services projekt
echo
echo "Böngészőben: $BASE"
echo "Takarítás: docker stack rm projekt && docker swarm leave --force"
