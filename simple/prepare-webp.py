"""Single-resolution WebP build for testing over slow connections."""
import hashlib
import json
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

output = Path('dist/webp')
recipe = Path(__file__).read_bytes()

manifest = output / 'manifest.json'
previous = json.loads(manifest.read_text()) if manifest.exists() else {}

def render(path):
    name = 'P00' if path.stem == 'P00_alpha' else path.stem
    group = 'images' if path.parent.name == 'art' else path.parent.name
    key = f'{group}/{name}'
    version = hashlib.sha256(recipe + path.read_bytes()).hexdigest()[:16]
    dest = output / (key + '.webp')
    with Image.open(path) as image:
        size = image.size
        if path.suffix == '.png':
            dest.parent.mkdir(parents=True, exist_ok=True)
            if not dest.exists() or not dest.stat().st_size or previous.get(key,[None])[-1] != version:
                edge = 1080 if name == 'Randy' else 1440
                image.thumbnail((edge, edge), Image.Resampling.LANCZOS)
                image.save(dest, quality=82, method=6)
    return key, [*size, version]

if __name__ == '__main__':
    sources = [p for p in Path('art').glob('*.png') if p.stem != 'P00']
    for group in ('photos','screens'):
        sources.extend(Path('public',group).glob('*.webp'))
    sources.append(Path('public/youtube-3d.png'))
    with ProcessPoolExecutor(4) as pool:
        data = json.dumps(dict(pool.map(render, sorted(sources))))
        manifest.write_text(data)
        print(data)
