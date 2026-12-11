"""Ensure every distinct legal pose is visibly different in at least one retained view."""
from pathlib import Path
from itertools import combinations
from PIL import Image,ImageChops
import json
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'docs/screenshots/printroom-2026-12-11'
objects=json.loads((ROOT/'docs/printroom-validation-result.json').read_text())['objects'];pairs=[]
for n,a in enumerate(objects,1):
 for first,second in combinations(range(len(a['states'])),2):
  changes=[]
  for angle in [0,90,180,270]:
   x=Image.open(out/f'object-{n}-pose-{first}-{angle}.png').convert('RGB');y=Image.open(out/f'object-{n}-pose-{second}-{angle}.png').convert('RGB')
   changes.append(bool(ImageChops.difference(x,y).getbbox()))
  assert any(changes),(a['id'],first,second)
  pairs.append({'asset':a['id'],'poses':[first,second],'differentAtAngles':changes})
assert len(pairs)==8
(ROOT/'docs/printroom-visual-result.json').write_text(json.dumps({'distinctPosePairs':pairs,'scope':'Pixel evidence complements manual contact-sheet/room/mobile review; no material or safety certification.'},indent=2)+'\n')
print('8 distinct legal pose pairs visibly differ')
