#!/bin/sh
# Writes /config.js from env vars at container start, so one image serves every
# environment. The values come from ConfigMap web-env in consumption-gitops.
# The nginx image entrypoint runs every executable *.sh in /docker-entrypoint.d/
# and stops the container start when one fails.
set -eu

out_dir=/var/run/runtime-config
api_base_url="${API_BASE_URL:-/api}"
enable_devtools="${ENABLE_DEVTOOLS:-false}"

# The URL goes into a JS string literal unescaped, so only plain URL characters
# are allowed (no quotes, backslashes, "<", spaces or control characters).
case "$api_base_url" in
  "" | *[!A-Za-z0-9._~:/?#@%+=,\&-]*)
    echo "$0: API_BASE_URL contains characters that are not allowed: '$api_base_url'" >&2
    exit 1
    ;;
esac

case "$enable_devtools" in
  true | false) ;;
  *)
    echo "$0: ENABLE_DEVTOOLS must be true or false, got '$enable_devtools'" >&2
    exit 1
    ;;
esac

mkdir -p "$out_dir"
cat > "$out_dir/config.js" <<CONFIG
window.__APP_CONFIG__ = { apiBaseUrl: "$api_base_url", enableDevtools: $enable_devtools };
CONFIG
