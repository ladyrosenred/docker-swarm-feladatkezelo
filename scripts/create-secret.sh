#!/usr/bin/env bash
# A manageren futtatandó. Véletlen jelszót generál; senkinek nem kell ismernie.
set -euo pipefail
if docker secret inspect db_password >/dev/null 2>&1; then
  echo "A db_password secret már létezik."
  exit 0
fi
openssl rand -base64 24 | tr -d '\n' | docker secret create db_password -
docker secret ls
