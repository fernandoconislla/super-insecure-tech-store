#!/usr/bin/env bash
# Run the lab with Kali's real eth0 IPv4 address in the startup banner.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

if ! command -v ip >/dev/null 2>&1; then
  echo "Error: iproute2 is required to detect the Kali eth0 address." >&2
  exit 1
fi
host_ip="$(ip -4 -o addr show dev eth0 scope global 2>/dev/null | awk 'NR==1 { split($4, a, "/"); print a[1] }')"
if [[ -z "$host_ip" ]]; then
  echo "Error: Kali eth0 has no assigned IPv4 address. Check: ip -4 addr show eth0" >&2
  exit 1
fi
export TECH_STORE_HOST_IP="$host_ip"
echo "[LAB] Detected Kali eth0 IPv4: $TECH_STORE_HOST_IP"
if [[ "$EUID" -eq 0 ]]; then
  exec docker compose up "$@"
else
  exec sudo --preserve-env=TECH_STORE_HOST_IP docker compose up "$@"
fi
