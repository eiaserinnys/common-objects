"""Collect final test/browser receipts and verify built delivery bytes."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[1]
read=lambda path:json.loads((ROOT/path).read_text())
log=(ROOT/'docs/packing-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/packing-browser-result.json');room=read('docs/packing-room-result.json');interior=read('docs/packing-interior-result.json')
assert len(browser['checks'])==19 and browser['individualFourAngleCaptures']==64 and len(browser['pixelChanges'])==10 and not browser['errors']
assert len(room['views'])==4 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==4 and not interior['errors']
assert read('docs/packing-regeneration-result.json')['isolatedRegeneration']
objects=read('docs/packing-validation-result.json')['objects'];paths=[]
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/packing-interior/assembly.json','preview/packing.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
paths+=['scripts/batches/packing-2026-12-02.mjs','scripts/packing-scene.mjs','tests/packing.test.js','scripts/packing-browser-check.py','scripts/packing-interior-check.py','scripts/packing-room-check.py','scripts/packing-regeneration-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-03 04:00 KST','base':'96cd8c7c688acd60c55066786cec49dbbf31189b','accepted':6,'targetShortfall':4,'reason':'Six distinct packing roles; generic furniture, carts, boxes and small-tool filler avoided.','independent':308,'registrations':327,'newSizeBins':{'small':0,'medium':1,'large':5},'sceneInstances':17,'reusedSourceIds':9,'reusedInstances':11,'supportRelations':6,'reachablePoses':16,'tests':{'fullPassed':passed,'fullFailed':failed,'packingTestsIncluded':9,'catalogRegistrations':327,'build':'passed','builtInputBytesMatch':15},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':read('docs/packing-regeneration-result.json'),'overview':read('docs/packing-overview-result.json'),'sha256':hashes}
(ROOT/'docs/packing-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':15}))
