#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
set -euo pipefail
echo "# T3 – Hibatűrés: konténer leállítása ($(date -Is))"
CID="$(docker ps -q --filter label=com.docker.swarm.service.name=projekt_api | head -n1)"
[ -n "$CID" ] || { echo "Ezen a node-on nincs api konténer – futtasd a T2 után (3 replika)."; exit 1; }
echo "## Előtte"; docker service ps projekt_api
echo "## Leállított konténer: $CID"; docker rm -f "$CID"
for i in $(seq 1 30); do
  REPL="$(docker service ls --filter name=projekt_api --format '{{.Replicas}}')"
  echo "  $(date +%T) replikák: $REPL"
  [ "$REPL" = "3/3" ] && [ "$i" -gt 2 ] && break
  sleep 3
done
echo "## Utána (a régi task Failed/Shutdown, az új Running)"; docker service ps projekt_api
