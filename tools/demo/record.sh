#!/bin/sh
# Films the demo and takes the pictures of the README, on containers and an
# empty database of their own. Your data is not touched.
# Needs Docker, Node.js, "npm install", "npx playwright install chromium", and ffmpeg.
# Options: --no-build uses the current image, --shots only takes the pictures,
# --keep leaves the containers running.
set -eu
cd "$(dirname "$0")/../.."
build="--build"; keep=""; only=""
for option in "$@"; do
  case $option in --no-build) build="--no-build" ;; --keep) keep=1 ;; --shots) only=shots ;; esac
done
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing"; exit 1; }

env_file=$(mktemp); work=$(mktemp -d)
{ node tools/generate-secrets.mjs; printf 'SITE_URL=https://localhost:8543\nHTTPS_PORT=8543\nHTTP_PORT=8188\nMAIL_PORT=8126\n'; } > "$env_file"
stack() { docker compose -p hertz-demo --env-file "$env_file" "$@"; }
finish() { [ -n "$keep" ] || stack down -v >/dev/null 2>&1; rm -rf "$env_file" "$work"; }
trap finish EXIT

stack down -v >/dev/null 2>&1
stack up -d --wait $build >/dev/null 2>"$work/log" || { tail "$work/log"; exit 1; }
HERTZ_DEMO=$(stack run --rm -T demo 2>/dev/null) WORK=$work ONLY=$only node tools/demo/record.mjs
[ -z "$only" ] || exit 0

mkdir -p docs/media
films() { ffmpeg -v error -y -f concat -safe 0 -i "$work/frames.txt" -f concat -safe 0 -i "$work/captions.txt" "$@"; }
# The captions are under the film, so that they never hide the app.
films -filter_complex "[0]fps=30,scale=1280:800[a];[1]fps=30[b];[a][b]vstack=shortest=1,format=yuv420p" \
  -c:v libx264 -preset slow -crf 23 -movflags +faststart docs/media/demo.mp4
# Twice as fast, smaller, and with few colours: it must stay under 10 MB.
ffmpeg -v error -y -i docs/media/demo.mp4 -filter_complex \
  "setpts=PTS/2,fps=8,scale=820:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" \
  docs/media/demo.gif
ls -l docs/media
