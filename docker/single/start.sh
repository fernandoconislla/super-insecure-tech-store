#!/bin/bash
set -euo pipefail

pids=()
shutdown() {
  trap - TERM INT
  for pid in "${pids[@]}"; do kill -TERM "$pid" 2>/dev/null || true; done
  wait || true
}
trap shutdown TERM INT

gosu node node /work/apps/api/dist/server.js & pids+=("$!")
gosu node node /work/services/supplier/server.mjs & pids+=("$!")
gosu node node /work/services/internal-target/server.mjs & pids+=("$!")
gosu node node /work/services/resource-monitor/server.mjs & pids+=("$!")
nginx -g 'daemon off;' & pids+=("$!")

# Print the welcome banner only after the public API and supplier portal respond.
ready=false
for i in {1..60}; do
  if node -e 'Promise.all(["http://127.0.0.1:8090/api/health","http://127.0.0.1:8091/supplier/login"].map(u=>fetch(u,{signal:AbortSignal.timeout(1500)}).then(r=>{if(!r.ok)throw Error(u)}))).catch(()=>process.exit(1))' >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done

if [[ "$ready" != true ]]; then
  echo "[ERROR] Tech Store services did not become ready within the startup checks." >&2
  shutdown
  exit 1
fi

host_ip="${TECH_STORE_HOST_IP:-<RUN-SUDO-BASH-RUN.SH-FOR-ETH0-IP>}"
cat <<BANNER

============================================================
 Super Insecure Tech Store is running
 OWASP API Security Top 10:2023
============================================================

Access URLs:

  Local (Kali):
    http://127.0.0.1:8090
    http://127.0.0.1:8090/challenges
    http://127.0.0.1:8090/api/docs
    http://127.0.0.1:8091/supplier/login

  From Burp / another VM / LAN (Kali eth0 IPv4):
    http://${host_ip}:8090
    http://${host_ip}:8091/supplier/login

  Administration:
    http://127.0.0.1:8090/integrations
    http://127.0.0.1:8090/monitor

Do not use Docker internal IPs such as 172.x.x.x
for browser or Burp access.
To detect Kali eth0 automatically, start with:
  sudo bash run.sh
Or inspect it manually:
  ip -4 addr show eth0

Laboratory:
  - One Docker container; ports 8090 and 8091 are published.
  - Ten deliberately vulnerable API scenarios.
  - HTTP requests appear below (method, path, status, time).
  - Supplier changes and synchronization outcomes are logged.
  - Passwords, JWTs, cookies and request bodies are not logged.

Stop with Ctrl+C, then run: sudo docker compose down
============================================================

BANNER

wait -n "${pids[@]}" || true
shutdown
exit 1
