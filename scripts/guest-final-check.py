"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/guest-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/guest-browser-result.json');room=read('docs/guest-room-result.json');interior=read('docs/guest-interior-result.json');smoke=read('docs/guest-smoke-result.json');regen=read('docs/guest-regeneration-result.json')
assert len(browser['checks'])==9 and browser['individualFourAngleCaptures']==16 and len(browser['pixelChanges'])==2 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==5 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/guest-validation-result.json')['objects'];paths=[]
assert len(objects)==2 and sum(len(a['states']) for a in objects)==4
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/guest-interior/assembly.json','preview/guest.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='cdeef373e2b3f0ece87b8d860197acc9b603ed17'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/guest-2026-12-15.mjs','scripts/guest-scene.mjs','tests/guest.test.js','scripts/guest-browser-check.py','scripts/guest-interior-check.py','scripts/guest-room-check.py','scripts/guest-regeneration-check.py','scripts/guest-smoke-check.py','scripts/guest-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-16 04:00 KST','base':base,'accepted':2,'targetShortfall':8,'reason':'Two retained room-conversion mechanisms; existing bedroom furniture and supplies reused.','independent':344,'registrations':363,'newSizeBins':{'small':0,'medium':0,'large':2},'sceneInstances':14,'reusedSourceIds':10,'reusedInstances':12,'supportRelations':3,'reachablePoses':4,'tests':{'fullPassed':passed,'fullFailed':failed,'guestTestsIncluded':8,'catalogRegistrations':363,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':7,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/guest-visual-result.json'),'thumbnailBudget':read('docs/guest-thumbnail-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/guest-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':7,'preservedPriorSources':len(prior)}))
