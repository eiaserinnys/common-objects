"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/bathing-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/bathing-browser-result.json');room=read('docs/bathing-room-result.json');interior=read('docs/bathing-interior-result.json');smoke=read('docs/bathing-smoke-result.json');regen=read('docs/bathing-regeneration-result.json')
assert len(browser['checks'])==12 and browser['individualFourAngleCaptures']==44 and len(browser['pixelChanges'])==7 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==4 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/bathing-validation-result.json')['objects'];paths=[]
assert len(objects)==4 and sum(len(a['states']) for a in objects)==11
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/bathing-interior/assembly.json','preview/bathing.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='d17a041e2d4858f96c120202eb22b04ad39e8722'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/bathing-2026-12-05.mjs','scripts/bathing-scene.mjs','tests/bathing.test.js','scripts/bathing-browser-check.py','scripts/bathing-interior-check.py','scripts/bathing-room-check.py','scripts/bathing-regeneration-check.py','scripts/bathing-smoke-check.py','scripts/bathing-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-06 04:00 KST','base':base,'accepted':4,'targetShortfall':6,'reason':'Four distinct bathing/transfer/adjustable care configurations; existing seats, rail, wheelchair and hygiene props reused, no filler.','independent':324,'registrations':343,'newSizeBins':{'small':0,'medium':0,'large':4},'sceneInstances':14,'reusedSourceIds':8,'reusedInstances':10,'supportRelations':4,'reachablePoses':11,'tests':{'fullPassed':passed,'fullFailed':failed,'bathingTestsIncluded':9,'catalogRegistrations':343,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':11,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/bathing-visual-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/bathing-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':11,'preservedPriorSources':len(prior)}))
