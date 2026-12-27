#!/bin/bash
# Prépare le dossier du site : publier.sh <dossier de sortie> (npm i firebase@13.5.1 esbuild dans $NODE_PATH/.. d'abord)
set -euo pipefail
S="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$1"; mkdir -p "$OUT"
esbuild "$S/enligne/enligne.src.js" --bundle --minify --format=iife --target=safari15 --legal-comments=eof --outfile="$OUT/enligne.js" --log-level=warning
cp "$S"/assets/{core.js,ui.js,style.css} "$S"/enligne/index.html "$OUT/"
[ -f "$S/enligne/config.js" ] && cp "$S/enligne/config.js" "$OUT/" || true
touch "$OUT/.nojekyll"
