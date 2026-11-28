#!/usr/bin/env bash
set -euo pipefail

# One-time compatibility migration for installations created before the Tech Store rebrand.
# Never deletes the source volume or overwrites an existing destination.
legacy_volume="${1:-}"
destination_volume="${TECH_STORE_DATA_VOLUME:-tech_store_data}"

if [[ -z "$legacy_volume" ]]; then
  echo "Usage: bash scripts/migrate-legacy-volume.sh <existing-docker-volume>" >&2
  echo "Find candidates: docker volume ls --format '{{.Name}}' | grep '_nexora_data$'" >&2
  exit 2
fi
if [[ "$legacy_volume" == "$destination_volume" ]]; then
  echo "Source and destination volumes must differ." >&2
  exit 2
fi
if ! docker volume inspect "$legacy_volume" >/dev/null 2>&1; then
  echo "Source volume not found: $legacy_volume" >&2
  exit 1
fi

echo "This stops the lab container and copies the original store data into $destination_volume."
echo "Original volume $legacy_volume will remain untouched."
docker compose down
docker volume create "$destination_volume" >/dev/null
docker run --rm \
  --mount "type=volume,source=$legacy_volume,target=/source,readonly" \
  --mount "type=volume,source=$destination_volume,target=/destination" \
  alpine:3.20 sh -ec '
    if [ -n "$(ls -A /destination)" ]; then
      echo "Destination is not empty; refusing to overwrite lab data." >&2
      exit 1
    fi
    cp -a /source/. /destination/
  '
echo "Store data copied. Start the lab with: docker compose up -d --build --wait"
