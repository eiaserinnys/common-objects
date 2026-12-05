"""Ensure every distinct legal pose is visibly different in at least one retained view."""
from pathlib import Path
from itertools import combinations
from PIL import Image,ImageChops
import json
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'docs/screenshots/bathing-2026-12-05'
objects=json.loads((ROOT/'docs/bathing-validation-result.json').read_text())['objects'];pairs=[]
for n,a in enumerate(objects,1):
 for first,second in combinations(range(len(a['states'])),2):
  changes=[]
  for angle in [0,90,180,270]:
   x=Image.open(out/f'object-{n}-pose-{first}-{angle}.png').convert('RGB');y=Image.open(out/f'object-{n}-pose-{second}-{angle}.png').convert('RGB')
   changes.append(bool(ImageChops.difference(x,y).getbbox()))
  assert any(changes),(a['id'],first,second)
  pairs.append({'asset':a['id'],'poses':[first,second],'differentAtAngles':changes})
assert len(pairs)==11
(ROOT/'docs/bathing-visual-result.json').write_text(json.dumps({'distinctPosePairs':pairs,'scope':'Pixel evidence complements manual contact-sheet/room/mobile review; no material or safety certification.'},indent=2)+'\n')
print('11 distinct legal pose pairs visibly differ')
