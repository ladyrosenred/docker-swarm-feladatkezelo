#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
# A manageren, a repó gyökeréből futtatandó.
set -euo pipefail
: "${DOCKERHUB_USER:?Állítsd be: export DOCKERHUB_USER=...}"
: "${SITE_ADDRESS:?Állítsd be: export SITE_ADDRESS=<fqdn> (helyben: http://localhost)}"
export SITE_ADDRESS
cd "$(dirname "$0")/.."
docker stack config -c stack.yml >/dev/null
docker stack deploy --detach=false -c stack.yml projekt
docker stack services projekt
