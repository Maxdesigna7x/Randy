from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
with ZipFile('At-Scale.zip','w',ZIP_DEFLATED) as z:
 for p in sorted(Path('dist').rglob('*')):
  if p.is_file():z.write(p,p.relative_to('dist'))
with ZipFile('At-Scale.zip') as z:
 assert z.testzip() is None
 print(len(z.namelist()),Path('At-Scale.zip').stat().st_size)
