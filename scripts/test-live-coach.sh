#!/usr/bin/env bash
# Local operator only: never store the key on disk or pass it as an argument.
set +x
set -eu
cd "$(dirname "$0")/.."
if [[ -z "${DEEPSEEK_API_KEY:-}" ]]; then
  read -r -s -p 'DeepSeek API key (hidden): ' DEEPSEEK_API_KEY
  printf '\n'
fi
test -n "$DEEPSEEK_API_KEY"
export DEEPSEEK_API_KEY STEMPATH_LIVE_TEST=yes
exec ./node_modules/.bin/vitest run tests/live-coach.test.ts --reporter=verbose
