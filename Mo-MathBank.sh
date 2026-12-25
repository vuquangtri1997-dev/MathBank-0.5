#!/bin/bash
# Chạy bằng bash Mo-MathBank.sh trong thư mục dự án.
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)'; then
  echo "Hãy cài Node.js 24 LTS hoặc mới hơn từ https://nodejs.org/ rồi mở lại Terminal."
  exit 1
fi
export PORT="${PORT:-3000}"
if [ "$(uname)" = "Darwin" ]; then
  (
    for attempt in {1..20}; do
      sleep 0.4
      if curl -fsS --max-time 2 "http://127.0.0.1:$PORT/" 2>/dev/null | grep -q '<title>MathBank'; then
        open "http://127.0.0.1:$PORT/"
        break
      fi
    done
  ) &
fi
exec node server/index.mjs
