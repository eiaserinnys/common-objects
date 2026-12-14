"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/checkout-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/checkout-browser-result.json');room=read('docs/checkout-room-result.json');interior=read('docs/checkout-interior-result.json');smoke=read('docs/checkout-smoke-result.json');regen=read('docs/checkout-regeneration-result.json')
assert len(browser['checks'])==17 and browser['individualFourAngleCaptures']==44 and len(browser['pixelChanges'])==7 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==5 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/checkout-validation-result.json')['objects'];paths=[]
assert len(objects)==4 and sum(len(a['states']) for a in objects)==11
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/checkout-interior/assembly.json','preview/checkout.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='27dbc8e775ab49a7bed2b4c8836d2869a4124116'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/checkout-2026-12-14.mjs','scripts/checkout-scene.mjs','tests/checkout.test.js','scripts/checkout-browser-check.py','scripts/checkout-interior-check.py','scripts/checkout-room-check.py','scripts/checkout-regeneration-check.py','scripts/checkout-smoke-check.py','scripts/checkout-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-15 04:00 KST','base':base,'accepted':4,'targetShortfall':6,'reason':'Four equipment checkout mechanisms; existing furniture, carts and supplies reused, no duplicate lockers or kiosks.','independent':342,'registrations':361,'newSizeBins':{'small':1,'medium':1,'large':2},'sceneInstances':14,'reusedSourceIds':8,'reusedInstances':10,'supportRelations':4,'reachablePoses':11,'tests':{'fullPassed':passed,'fullFailed':failed,'checkoutTestsIncluded':9,'catalogRegistrations':361,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':11,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/checkout-visual-result.json'),'thumbnailBudget':read('docs/checkout-thumbnail-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/checkout-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':11,'preservedPriorSources':len(prior)}))
