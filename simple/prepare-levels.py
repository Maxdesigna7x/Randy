"""Generate progressive assets and emit the image manifest for build.mjs."""
import argparse
import hashlib
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from tempfile import NamedTemporaryFile

from PIL import Image

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / 'dist/levels'
MANIFEST = OUTPUT / 'manifest.json'
# A change to the generator also invalidates previously encoded images.
RECIPE = hashlib.sha256(Path(__file__).read_bytes()).digest()


def render(job):
    source, previous, force = job
    art = source.parent.name == 'art'
    group = 'images' if art else source.parent.name
    key = group + '/' + ('P00' if source.stem == 'P00_alpha' else source.stem)
    base = OUTPUT / key
    base.parent.mkdir(parents=True, exist_ok=True)
    version = hashlib.sha256(RECIPE + source.read_bytes()).hexdigest()[:16]
    cached = not force and previous.get(key, [None])[-1] == version
    generated = 0
    with Image.open(source) as original:
        width, height = original.size
        # Photos and screenshots already have a full-resolution WebP.
        for edge, quality in [(96, 30), (520, 60)] + ([(1440, 75)] if art else []):
            ext = '.webp' if edge == 96 else '.avif'
            output = base.with_name(f'{base.name}-{edge}{ext}')
            if cached and output.is_file() and output.stat().st_size:
                continue
            im = original.copy()
            im.thumbnail((edge, edge), Image.Resampling.LANCZOS)
            with NamedTemporaryFile(dir=base.parent, suffix=ext, delete=False) as f:
                tmp = Path(f.name)
            try:
                im.save(tmp, quality=quality, speed=6, max_threads=1, method=5)
                tmp.chmod(0o644)
                tmp.replace(output)
            finally:
                tmp.unlink(missing_ok=True)
            generated += 1
    return key, [width, height, version], generated


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--force-image', type=Path, action='append', default=[],
                        help='Regenerate one source even if unchanged, e.g. art/C05.png')
    args = parser.parse_args()
    sources = [p for p in (ROOT / 'art').glob('*.png') if p.stem != 'P00']
    for folder in ('photos', 'screens'):
        sources.extend((ROOT / 'public' / folder).glob('*.webp'))
    forced = {p.resolve() for p in args.force_image}
    unknown = forced.difference(sources)
    if unknown:
        parser.error('Unknown image source: ' + ', '.join(map(str, unknown)))
    previous = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    jobs = ((p, previous, p in forced) for p in sorted(sources))
    with ProcessPoolExecutor(min(6, os.cpu_count() or 1)) as pool:
        rows = list(pool.map(render, jobs, chunksize=4))
    manifest = json.dumps({key: info for key, info, _ in rows}, sort_keys=True)
    if not MANIFEST.exists() or MANIFEST.read_text() != manifest:
        MANIFEST.write_text(manifest)
    changed = [key for key, _, count in rows if count]
    print(f'{len(rows)} fuentes, {sum(row[2] for row in rows)} versiones generadas',
          ', '.join(changed) if len(changed) <= 8 else '', file=sys.stderr)
    print(manifest)


if __name__ == '__main__':
    main()
