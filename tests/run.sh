#!/bin/sh
# Full test on an empty database, with its own containers and volume.
# Options: --no-build uses the current image, --keep leaves the stack running.
set -eu
cd "$(dirname "$0")/.."
build="--build"; keep=""
for option in "$@"; do
  case $option in --no-build) build="--no-build" ;; --keep) keep=1 ;; esac
done

env_file=$(mktemp)
{ node tools/generate-secrets.mjs; echo "GITHUB_CLIENT_ID=test"; echo "GITHUB_CLIENT_SECRET=test"; } > "$env_file"
stack() { docker compose --env-file "$env_file" -f docker-compose.yml -f docker-compose.test.yml "$@"; }
finish() { [ -n "$keep" ] || stack down -v >/dev/null 2>&1; rm -f "$env_file"; }
trap finish EXIT

stack down -v >/dev/null 2>&1
stack up -d --wait $build >/dev/null 2>&1 || { stack ps -a; stack logs --tail 30; exit 1; }
status=0
node tests/e2e.mjs || status=$?
echo "Server log:"
stack logs --no-log-prefix app
exit $status
