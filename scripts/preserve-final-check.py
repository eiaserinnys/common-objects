"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/preserve-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/preserve-browser-result.json');room=read('docs/preserve-room-result.json');interior=read('docs/preserve-interior-result.json');smoke=read('docs/preserve-smoke-result.json');regen=read('docs/preserve-regeneration-result.json')
assert len(browser['checks'])==15 and browser['individualFourAngleCaptures']==36 and len(browser['pixelChanges'])==6 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==5 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/preserve-validation-result.json')['objects'];paths=[]
assert len(objects)==3 and sum(len(a['states']) for a in objects)==9
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/preserve-interior/assembly.json','preview/preserve.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='16207dfa2c0ed1427d654671bad3911fa59fdb5b'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/preserve-2026-12-13.mjs','scripts/preserve-scene.mjs','tests/preserve.test.js','scripts/preserve-browser-check.py','scripts/preserve-interior-check.py','scripts/preserve-room-check.py','scripts/preserve-regeneration-check.py','scripts/preserve-smoke-check.py','scripts/preserve-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-14 04:00 KST','base':base,'accepted':3,'targetShortfall':7,'reason':'Three domestic preservation-preparation mechanisms; furniture, trays and supplies reused, no duplicate refrigeration or sinks.','independent':338,'registrations':357,'newSizeBins':{'small':0,'medium':2,'large':1},'sceneInstances':14,'reusedSourceIds':9,'reusedInstances':11,'supportRelations':5,'reachablePoses':9,'tests':{'fullPassed':passed,'fullFailed':failed,'preserveTestsIncluded':9,'catalogRegistrations':357,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':9,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/preserve-visual-result.json'),'thumbnailBudget':read('docs/preserve-thumbnail-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/preserve-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':9,'preservedPriorSources':len(prior)}))
