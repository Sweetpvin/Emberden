#!/bin/sh
# Prepara la interfaz (React) y abre Emberden en Linux.
cd "$(dirname "$0")" || exit 1

./node_modules/esbuild/bin/esbuild interfaz/App.jsx --bundle --minify --jsx=automatic \
  --define:process.env.NODE_ENV='"production"' \
  --outfile=interfaz/compilado/app.js --log-level=warning || exit 1

exec ./node_modules/electron/dist/electron . "$@"
