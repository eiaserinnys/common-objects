"""Collect final test/browser receipts and verify built delivery bytes."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[1]
read=lambda path:json.loads((ROOT/path).read_text())
log=(ROOT/'docs/greenhouse-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/greenhouse-browser-result.json');room=read('docs/greenhouse-room-result.json');interior=read('docs/greenhouse-interior-result.json')
assert len(browser['checks'])==16 and browser['individualFourAngleCaptures']==60 and len(browser['pixelChanges'])==9 and not browser['errors']
assert len(room['views'])==4 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==7 and not interior['errors']
assert read('docs/greenhouse-regeneration-result.json')['isolatedRegeneration']
objects=read('docs/greenhouse-validation-result.json')['objects'];paths=[]
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/greenhouse-interior/assembly.json','preview/greenhouse.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
paths+=['scripts/batches/greenhouse-2026-12-04.mjs','scripts/greenhouse-scene.mjs','tests/greenhouse.test.js','scripts/greenhouse-browser-check.py','scripts/greenhouse-interior-check.py','scripts/greenhouse-room-check.py','scripts/greenhouse-regeneration-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-05 04:00 KST','base':'19c683ad110c6b6cf4db2bc53c9b3436b45c339e','accepted':6,'targetShortfall':4,'reason':'Six distinct indoor horticultural anchors; existing tools, stool and walls reused.','independent':320,'registrations':339,'newSizeBins':{'small':0,'medium':1,'large':5},'sceneInstances':17,'reusedSourceIds':8,'reusedInstances':11,'supportRelations':7,'reachablePoses':15,'tests':{'fullPassed':passed,'fullFailed':failed,'greenhouseTestsIncluded':9,'catalogRegistrations':339,'build':'passed','builtInputBytesMatch':15},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':read('docs/greenhouse-regeneration-result.json'),'sha256':hashes}
import subprocess
upstream=subprocess.check_output(['git','show','19c683ad110c6b6cf4db2bc53c9b3436b45c339e:scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
smoke=read('docs/greenhouse-smoke-result.json');assert smoke['checks']==2 and smoke['mode']=='smoke' and smoke['upstreamScriptUnmodified']
result['upstreamSmoke']=smoke
result['upstreamSmokeSha256']=hashlib.sha256(upstream).hexdigest()
(ROOT/'docs/greenhouse-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':15}))
