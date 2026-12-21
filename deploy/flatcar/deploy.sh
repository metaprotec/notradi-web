#!/usr/bin/env bash
set -euo pipefail

DEPLOY_PATH="${DEPLOY_PATH:-/home/core/notradi-kit/notradi-web}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"
DEPLOY_REF="${DEPLOY_REF:-origin/${DEPLOY_BRANCH}}"
ENV_FILE="${ENV_FILE:-.env}"
IMAGE_NAME="${IMAGE_NAME:-notradi-web}"
CONTAINER_NAME="${CONTAINER_NAME:-notradi-web-publica}"
BIND_IP="${BIND_IP:-172.20.10.224}"
BIND_PORT="${BIND_PORT:-8082}"

cd "$DEPLOY_PATH"

test -f "$ENV_FILE" || {
  echo "ERROR: falta $DEPLOY_PATH/$ENV_FILE con la configuración de producción" >&2
  exit 1
}

git fetch --quiet origin
git checkout --quiet -B "$DEPLOY_BRANCH" "$DEPLOY_REF"
git reset --quiet --hard "$DEPLOY_REF"

IMAGE_TAG="${DEPLOY_REF//\//-}"
IMAGE="${IMAGE_NAME}:${IMAGE_TAG}"

docker build --pull -t "$IMAGE" .

docker rm -f "$CONTAINER_NAME" 2>/dev/null || true
docker run -d \
  --name "$CONTAINER_NAME" \
  --restart unless-stopped \
  --env-file "$ENV_FILE" \
  -p "${BIND_IP}:${BIND_PORT}:80" \
  "$IMAGE"

curl --fail --retry 5 --retry-delay 2 "http://${BIND_IP}:${BIND_PORT}/"
docker image prune -f >/dev/null
