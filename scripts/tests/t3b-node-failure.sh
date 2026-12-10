#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
# Node-szintű hibatűrés: swarm-worker1 leállítása, majd visszaindítása.
set -euo pipefail
export PATH="$PATH:/c/Program Files/Microsoft SDKs/Azure/CLI2/wbin"
. "$(dirname "$0")/../lib-ssh.sh"
echo "# T3b – Node kiesése ($(date -Is))"
echo "## Előtte"; mgr 'docker node ls; docker stack ps projekt --filter desired-state=running'
az vm stop -g rg-swarm-projekt -n swarm-worker1 -o none
echo "## swarm-worker1 leállítva; várakozás az átütemezésre (60 s)"; sleep 60
mgr 'docker node ls; docker stack ps projekt --filter desired-state=running'
echo "## Az alkalmazás közben is elérhető:"; curl -fsS "https://$FQDN/api/info"; echo
az vm start -g rg-swarm-projekt -n swarm-worker1 -o none
echo "## swarm-worker1 visszaindítva"; sleep 30
mgr 'docker node ls'
echo "## Kiegyensúlyozás (a Swarm magától nem rendezi át a futó taskokat)"
mgr 'docker service update --force --detach=false projekt_api >/dev/null; docker service update --force --detach=false projekt_web >/dev/null; docker stack ps projekt --filter desired-state=running'
