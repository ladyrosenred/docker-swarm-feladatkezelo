#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
set -euo pipefail
echo "# T2 – Skálázás ($(date -Is))"
echo "## Előtte"; docker service ls --filter name=projekt_api
docker service scale projekt_api=3
echo "## Utána"; docker service ls --filter name=projekt_api
docker service ps projekt_api --filter desired-state=running
echo "## Terheléselosztás: 6 kérés, melyik replika válaszol"
for i in 1 2 3 4 5 6; do curl -fsS http://127.0.0.1/api/info; echo; done
