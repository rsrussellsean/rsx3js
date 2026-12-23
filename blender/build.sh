#!/usr/bin/env bash
# Rebuild models in parallel, then compress for the web. Usage: blender/build.sh [asset ...]
cd "$(dirname "$0")/.."; BL="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; A=("$@"); [ $# = 0 ] && A=(avatar laptop throne desk)
one() { "$BL" -b --factory-startup -P "blender/$1.py" ${PREVIEW:+-- "$PREVIEW"} 2>&1 | grep -E "Error|Traceback|File \"|TRIS|LOGO"; node blender/compress.mjs "$1"; }
for a in "${A[@]}"; do one "$a" & done; wait; ls -la public/models
