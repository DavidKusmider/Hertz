#!/bin/sh
# Copies the local certificate authority out of the proxy, so that this
# computer can trust https://localhost. Only needed for local use.
set -eu
cd "$(dirname "$0")/.."
mkdir -p certificates
docker compose cp proxy:/data/caddy/pki/authorities/local/root.crt certificates/hertz-root.crt
cat <<'TEXT'

certificates/hertz-root.crt is ready. Add it to the trusted authorities:

  Windows (PowerShell as administrator)
    certutil -addstore -f Root certificates\hertz-root.crt
  macOS
    sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain certificates/hertz-root.crt
  Arch, Fedora
    sudo trust anchor certificates/hertz-root.crt
  Debian, Ubuntu
    sudo cp certificates/hertz-root.crt /usr/local/share/ca-certificates/ && sudo update-ca-certificates

Firefox has its own list: Settings > Privacy & Security > View Certificates > Authorities > Import.
Then restart the browser.
TEXT
