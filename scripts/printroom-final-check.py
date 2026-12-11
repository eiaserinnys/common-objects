"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/printroom-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/printroom-browser-result.json');room=read('docs/printroom-room-result.json');interior=read('docs/printroom-interior-result.json');smoke=read('docs/printroom-smoke-result.json');regen=read('docs/printroom-regeneration-result.json')
assert len(browser['checks'])==14 and browser['individualFourAngleCaptures']==40 and len(browser['pixelChanges'])==6 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==5 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/printroom-validation-result.json')['objects'];paths=[]
assert len(objects)==4 and sum(len(a['states']) for a in objects)==10
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/printroom-interior/assembly.json','preview/printroom.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='1067ec5b157cb584b30bf781a8eb7319cf2e8ff7'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/printroom-2026-12-11.mjs','scripts/printroom-scene.mjs','tests/printroom.test.js','scripts/printroom-browser-check.py','scripts/printroom-interior-check.py','scripts/printroom-room-check.py','scripts/printroom-regeneration-check.py','scripts/printroom-smoke-check.py','scripts/printroom-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-12 04:00 KST','base':base,'accepted':4,'targetShortfall':6,'reason':'Four distinct office finishing/presentation configurations; existing printer, cart, shredder and stationery reused, no filler.','independent':332,'registrations':351,'newSizeBins':{'small':0,'medium':0,'large':4},'sceneInstances':14,'reusedSourceIds':8,'reusedInstances':10,'supportRelations':4,'reachablePoses':10,'tests':{'fullPassed':passed,'fullFailed':failed,'printroomTestsIncluded':9,'catalogRegistrations':351,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':11,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/printroom-visual-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/printroom-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':11,'preservedPriorSources':len(prior)}))
