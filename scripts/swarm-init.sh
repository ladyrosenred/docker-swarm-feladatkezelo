#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
# A laptopon, Git Bashből, a repó gyökeréből futtatandó.
set -euo pipefail
. "$(dirname "$0")/lib-ssh.sh"

echo "Várakozás a cloud-init befejezésére…"
mgr 'sudo cloud-init status --wait >/dev/null; docker --version'
for ip in 10.10.1.5 10.10.1.6; do wrk "$ip" 'sudo cloud-init status --wait >/dev/null; docker --version'; done

STATE="$(mgr "sudo docker info --format '{{.Swarm.LocalNodeState}}'")"
if [ "$STATE" != "active" ]; then
  mgr 'sudo docker swarm init --advertise-addr 10.10.1.4'
fi
TOKEN="$(mgr 'sudo docker swarm join-token -q worker')"

for ip in 10.10.1.5 10.10.1.6; do
  WSTATE="$(wrk "$ip" "sudo docker info --format '{{.Swarm.LocalNodeState}}'")"
  if [ "$WSTATE" != "active" ]; then
    wrk "$ip" "sudo docker swarm join --token $TOKEN 10.10.1.4:2377"
  fi
done

mgr 'sudo docker node ls'
