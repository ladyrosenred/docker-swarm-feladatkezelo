#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
# A manageren futtatandó; a Swarm állapotát bizonyítékként menti.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p docs/evidence
OUT="docs/evidence/allapot-$(date +%Y%m%d-%H%M%S).txt"
{
  echo "### docker node ls";            docker node ls
  echo; echo "### docker stack services projekt"; docker stack services projekt
  echo; echo "### docker stack ps projekt";       docker stack ps projekt --no-trunc=false
  echo; echo "### docker network ls (overlay)";   docker network ls --filter driver=overlay
  echo; echo "### docker volume ls";              docker volume ls
  echo; echo "### docker secret ls";              docker secret ls
} | tee "$OUT"
echo "Mentve: $OUT"
