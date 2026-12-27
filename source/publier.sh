#!/bin/bash
# Prépare le dossier du site : publier.sh <dossier de sortie> (npm i firebase@13.5.1 esbuild dans $NODE_PATH/.. d'abord)
set -euo pipefail
S="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$1"; mkdir -p "$OUT"
esbuild "$S/enligne/enligne.src.js" --bundle --minify --format=iife --target=safari15 --legal-comments=eof --outfile="$OUT/enligne.js" --log-level=warning
cp "$S"/assets/{core.js,logo.js,accueil.js,ui.js,style.css,portrait.jpg,portrait-tel.jpg,noto-800.woff2,noto-600.woff2,noto-600i.woff2,noto-licence.txt} "$S"/enligne/index.html "$OUT/"
[ -f "$S/enligne/config.js" ] && cp "$S/enligne/config.js" "$OUT/" || true
# Un numéro par version, pour que les navigateurs ne mélangent pas anciens et nouveaux fichiers.
V=$(cat "$OUT"/{core,logo,accueil,ui,enligne}.js "$OUT/style.css" | sha256sum | cut -c1-8)
sed -i -E "s/(src|href)=\"([a-z]+\.(js|css))\"/\\1=\"\\2?v=$V\"/g; s#<div id=\"app\">#<script>document.currentVersion='?v=$V'</script>&#" "$OUT/index.html"
touch "$OUT/.nojekyll"
