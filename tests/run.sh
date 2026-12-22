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
{ node tools/generate-secrets.mjs --local; cat <<'ENV'; } > "$env_file"
SITE_URL=https://localhost:8443
HTTPS_PORT=8443
HTTP_PORT=8088
MAIL_PORT=8026
SUPABASE_PORT=54322
GITHUB_ENABLED=true
GOOGLE_ENABLED=true
LINKEDIN_ENABLED=true
FACEBOOK_ENABLED=true
GITHUB_CLIENT_ID=test
GITHUB_CLIENT_SECRET=test
GOOGLE_CLIENT_ID=test-google
GOOGLE_CLIENT_SECRET=test
LINKEDIN_CLIENT_ID=test-linkedin
LINKEDIN_CLIENT_SECRET=test
FACEBOOK_CLIENT_ID=test-facebook
FACEBOOK_CLIENT_SECRET=test
ENV
stack() { docker compose --env-file "$env_file" -f docker-compose.yml -f docker-compose.local.yml -f docker-compose.test.yml "$@"; }
finish() { [ -n "$keep" ] || stack down -v >/dev/null 2>&1; rm -f "$env_file" "$env_file.log"; }
trap finish EXIT

stack down -v >/dev/null 2>&1
stack up -d --wait $build >/dev/null 2>"$env_file.log" || { tail -5 "$env_file.log"; stack ps -a; stack logs --tail 30; exit 1; }
demo=$(stack run --rm -T demo 2>/dev/null) || { echo "FAIL  the demo accounts"; stack logs --tail 30; exit 1; }
export HERTZ_DEMO="$demo"
status=0
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/e2e.mjs || status=$?
echo "Server log:"
stack logs --no-log-prefix app
exit $status
