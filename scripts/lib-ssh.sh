#!/usr/bin/env bash
# A laptopon: source scripts/lib-ssh.sh
set -a; . "$(dirname "${BASH_SOURCE[0]}")/../.env"; set +a
: "${FQDN:?A .env FQDN sora üres}"
SSH_KEY="$HOME/.ssh/swarm_projekt"
KNOWN_HOSTS="$HOME/.ssh/known_hosts_swarm_projekt"
SSH_OPTS=(-i "$SSH_KEY" -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile="$KNOWN_HOSTS" -o ServerAliveInterval=30)

mgr() { ssh "${SSH_OPTS[@]}" "azureuser@$FQDN" "$@"; }

wrk() {
  local ip="$1"; shift
  ssh "${SSH_OPTS[@]}" \
    -o "ProxyCommand=ssh -i $SSH_KEY -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=$KNOWN_HOSTS -W %h:%p azureuser@$FQDN" \
    "azureuser@$ip" "$@"
}
