#!/usr/bin/env bash
# Downloads the public-domain NASA masters into art-src/masters/ (gitignored). Idempotent.
# Sources and credit lines: art-src/SOURCES.md. Then run: pnpm --filter @veyra/web art
set -euo pipefail
cd "$(dirname "$0")/../art-src/masters"
UA="veyra-art-pipeline/1.0 (public-domain NASA imagery)"
nasa() { # nasa <nasa_id> <local name>
  fetch "https://images-assets.nasa.gov/image/$1/$1~orig.jpg" "$2"
}
fetch() { # fetch <url> <local name>
  if [ -s "$2" ]; then echo "have $2"; return; fi
  curl -fsSL -m 180 -A "$UA" -o "$2.part" "$1"
  case "$(file -b --mime-type "$2.part")" in image/*) mv "$2.part" "$2"; echo "got  $2";;
    *) echo "not an image: $1" >&2; rm -f "$2.part"; exit 1;; esac
}
nasa iss071e439624 limb-iss071e439624.jpg
nasa iss069e032117 sunrise-iss069e032117.jpg
nasa iss065e214537 night-limb-iss065e214537.jpg
nasa iss058e005282 aurora-iss058e005282.jpg
nasa iss071e418742 stars-iss071e418742.jpg
nasa iss068e025397 ocean-clouds-iss068e025397.jpg
nasa iss031e035310 sunglint-iss031e035310.jpg
nasa iss040e091208 city-lights-iss040e091208.jpg
# Equirectangular maps via the Wikimedia thumbnail service (3840 px is an allowed step).
fetch "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Land_shallow_topo_2048.jpg/3840px-Land_shallow_topo_2048.jpg" blue-marble-3840.jpg
sleep 2
fetch "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/BlackMarble20161km.jpg/3840px-BlackMarble20161km.jpg" black-marble-3840.jpg
