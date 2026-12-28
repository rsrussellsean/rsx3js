#!/usr/bin/env bash
# Rebuild teenage Russell (PART=head or body, KEEP=1 to skip), photograph him and join the pictures. Usage: scripts/head.sh front:neutral quarter:smile ...
cd "$(dirname "$0")/.."; [ -n "$KEEP" ] || "${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}" -b --factory-startup -P "blender/teen_${PART:-body}.py" 2>&1 | grep -E "Error|Traceback|File \"|DONE"
node scripts/head.mjs "$@"; f=(); for a in "$@"; do [[ $a == *:* ]] || a="$a:neutral"; f+=(".shots/head-${a//:/-}.png"); done
python -c "
import sys
from PIL import Image
ims=[Image.open(f).convert('RGB') for f in sys.argv[1:]]; w,h=ims[0].size; c=min(len(ims),2); r=(len(ims)+c-1)//c; s=Image.new('RGB',(w*c,h*r))
for k,i in enumerate(ims): s.paste(i,((k%c)*w,(k//c)*h))
s.save('.shots/sheet.png')" "${f[@]}"
