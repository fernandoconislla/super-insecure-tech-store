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
cat <<'BANNER'
============================================================
 SUPER INSECURE TECH STORE | OWASP API SECURITY TOP 10:2023
============================================================
 Lab services starting (single Docker container).
 Storefront and API : http://localhost:8090/shop
 Guided challenges  : http://localhost:8090/challenges
 Swagger API docs   : http://localhost:8090/api/docs
 Meridian Supply    : http://localhost:8091/supplier/login
 Admin monitor      : http://localhost:8090/monitor
------------------------------------------------------------
 HTTP requests and supplier sync outcomes appear below.
 Quiet paths: health checks and frequent monitor polling.
 Requests show method, path, status and response time.
 Credentials, JWTs, cookies and request bodies are NOT logged.
 Stop the lab with Ctrl+C, then sudo docker compose down.
============================================================
BANNER
wait -n "${pids[@]}" || true
shutdown
exit 1
