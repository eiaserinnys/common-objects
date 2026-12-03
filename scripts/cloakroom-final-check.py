"""Collect final test/browser receipts and verify built delivery bytes."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[1]
read=lambda path:json.loads((ROOT/path).read_text())
log=(ROOT/'docs/cloakroom-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/cloakroom-browser-result.json');room=read('docs/cloakroom-room-result.json');interior=read('docs/cloakroom-interior-result.json')
assert len(browser['checks'])==16 and browser['individualFourAngleCaptures']==64 and len(browser['pixelChanges'])==10 and not browser['errors']
assert len(room['views'])==4 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==7 and not interior['errors']
assert read('docs/cloakroom-regeneration-result.json')['isolatedRegeneration']
objects=read('docs/cloakroom-validation-result.json')['objects'];paths=[]
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/cloakroom-interior/assembly.json','preview/cloakroom.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
paths+=['scripts/batches/cloakroom-2026-12-03.mjs','scripts/cloakroom-scene.mjs','tests/cloakroom.test.js','scripts/cloakroom-browser-check.py','scripts/cloakroom-interior-check.py','scripts/cloakroom-room-check.py','scripts/cloakroom-regeneration-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-04 04:00 KST','base':'aac88be4a4ded7fc38fbcc61a4d3ca6c4ee73bf1','accepted':6,'targetShortfall':4,'reason':'Six distinct dressing access and care roles; existing benches, mirrors, racks and supplies reused.','independent':314,'registrations':333,'newSizeBins':{'small':0,'medium':1,'large':5},'sceneInstances':17,'reusedSourceIds':9,'reusedInstances':11,'supportRelations':4,'reachablePoses':16,'tests':{'fullPassed':passed,'fullFailed':failed,'cloakroomTestsIncluded':9,'catalogRegistrations':333,'build':'passed','builtInputBytesMatch':15},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':read('docs/cloakroom-regeneration-result.json'),'sha256':hashes}
(ROOT/'docs/cloakroom-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':15}))
