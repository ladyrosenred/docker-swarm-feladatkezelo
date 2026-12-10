#!/usr/bin/env bash
# [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
# specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.
# Git Bashből futtatandó a laptopon. Előfeltétel: az login.
set -euo pipefail
export PATH="$PATH:/c/Program Files/Microsoft SDKs/Azure/CLI2/wbin"

LOCATION="${LOCATION:-denmarkeast}"
RG="rg-swarm-projekt"
SIZE="${SIZE:-Standard_B1s}"
IMAGE="Canonical:ubuntu-24_04-lts:server:latest"
KEY="$HOME/.ssh/swarm_projekt.pub"
HERE="$(cd "$(dirname "$0")" && pwd)"
DNS_LABEL="${DNS_LABEL:-feladatkezelo-$(od -An -N3 -tx1 /dev/urandom | tr -d ' \n')}"
MY_IP="$(curl -fsS https://api.ipify.org)"

echo "Régió: $LOCATION, DNS-címke: $DNS_LABEL, SSH engedélyezve innen: $MY_IP"

az group create -n "$RG" -l "$LOCATION" -o none

az network nsg create -g "$RG" -n nsg-swarm -o none
az network nsg rule create -g "$RG" --nsg-name nsg-swarm -n Allow-SSH-MyIP --priority 100 \
  --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes "$MY_IP/32" --destination-port-ranges 22 -o none
az network nsg rule create -g "$RG" --nsg-name nsg-swarm -n Allow-HTTP --priority 110 \
  --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes Internet --destination-port-ranges 80 -o none
az network nsg rule create -g "$RG" --nsg-name nsg-swarm -n Allow-HTTPS --priority 120 \
  --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes Internet --destination-port-ranges 443 -o none

az network vnet create -g "$RG" -n vnet-swarm --address-prefix 10.10.0.0/16 \
  --subnet-name snet-swarm --subnet-prefix 10.10.1.0/24 -o none
# Az új VNet-ekben alapból nincs kimenő internet; a workereknek (nyilvános IP nélkül) kell a Docker letöltéséhez.
az network vnet subnet update -g "$RG" --vnet-name vnet-swarm -n snet-swarm --default-outbound-access true -o none

az network public-ip create -g "$RG" -n pip-swarm-manager --sku Standard \
  --allocation-method Static --dns-name "$DNS_LABEL" -o none

create_vm() {
  local name="$1" ip="$2" pip="$3"
  az vm create -g "$RG" -n "$name" --image "$IMAGE" --size "$SIZE" \
    --admin-username azureuser --ssh-key-values "$KEY" \
    --vnet-name vnet-swarm --subnet snet-swarm --private-ip-address "$ip" \
    --nsg nsg-swarm --public-ip-address "$pip" \
    --custom-data "$HERE/cloud-init.yaml" \
    --storage-sku Standard_LRS --os-disk-size-gb 30 -o none
  echo "Kész: $name ($ip)"
}

create_vm swarm-manager 10.10.1.4 pip-swarm-manager
create_vm swarm-worker1 10.10.1.5 ""
create_vm swarm-worker2 10.10.1.6 ""

FQDN="$(az network public-ip show -g "$RG" -n pip-swarm-manager --query dnsSettings.fqdn -o tsv)"
echo
echo "Manager FQDN: $FQDN"
echo "Írd be a .env fájlba: FQDN=$FQDN"
