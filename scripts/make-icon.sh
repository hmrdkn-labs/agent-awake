#!/bin/sh
# Build Resources/AppIcon.icns and assets/brand/icon.png from the vector artwork.
#   assets/brand/icon.svg        1024 canvas, 824px rounded tile with 100px margins (the macOS icon grid)
#   assets/brand/icon-small.svg  full-bleed variant with thicker shapes, used for pixel sizes up to 64
# icon.png gets the standard soft shadow outside the tile; the SVG itself is flat.
# SVGs are rasterised by scripts/render-svg.mjs, which uses Playwright's Chromium from ~/.cache/agent-awake-pw.
# One-time setup for the renderer (needs Node and npm):
#   mkdir -p ~/.cache/agent-awake-pw && cd ~/.cache/agent-awake-pw && npm init -y && npm install playwright && npx playwright install chromium
set -eu
cd "$(dirname "$0")/.."
OUT=assets/brand/icon.png
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
R="node scripts/render-svg.mjs"
export NODE_PATH="${NODE_PATH:-$HOME/.cache/agent-awake-pw/node_modules}"

$R assets/brand/icon.svg:1024:"$T/tile.png" \
  assets/brand/icon-small.svg:16:"$T/s16.png" assets/brand/icon-small.svg:32:"$T/s32.png" assets/brand/icon-small.svg:64:"$T/s64.png"
# the SVG already holds the margins; the shadow is cast by the tile and sits under it
magick -size 1024x1024 xc:none \
  \( "$T/tile.png" -background black -shadow 35x12+0+0 +repage \) -gravity center -geometry +0+10 -composite \
  "$T/tile.png" -geometry +0+0 -composite -depth 8 "$OUT"

I="$T/AppIcon.iconset"
mkdir "$I"
cp "$T/s16.png" "$I/icon_16x16.png"
cp "$T/s32.png" "$I/icon_16x16@2x.png"
cp "$T/s32.png" "$I/icon_32x32.png"
cp "$T/s64.png" "$I/icon_32x32@2x.png"
for s in 128 256 512; do
  magick "$OUT" -resize ${s}x${s} "$I/icon_${s}x${s}.png"
  magick "$OUT" -resize $((s * 2))x$((s * 2)) "$I/icon_${s}x${s}@2x.png"
done
iconutil -c icns "$I" -o Resources/AppIcon.icns
echo "built $OUT and Resources/AppIcon.icns"
