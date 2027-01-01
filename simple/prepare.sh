#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p public/images
if (( $# == 0 )); then set -- art/*.png; fi
for f in "$@"; do
  test -f "$f" || continue
  k=$(basename "$f" .png)
  [[ "$k" == C02 ]] && continue
  for width in 720 1440;do
    output="public/images/$k-$width.webp"
    if [[ "$f" -nt "$output" ]];then
      ffmpeg -nostdin -loglevel error -y -i "$f" -vf "scale='min($width,iw)':'min($width,ih)':force_original_aspect_ratio=decrease:flags=lanczos" -c:v libwebp -quality 88 -compression_level 5 "$output"
    fi
  done
done
