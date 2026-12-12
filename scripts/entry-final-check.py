"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/entry-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/entry-browser-result.json');room=read('docs/entry-room-result.json');interior=read('docs/entry-interior-result.json');smoke=read('docs/entry-smoke-result.json');regen=read('docs/entry-regeneration-result.json')
assert len(browser['checks'])==13 and browser['individualFourAngleCaptures']==32 and len(browser['pixelChanges'])==5 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==5 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/entry-validation-result.json')['objects'];paths=[]
assert len(objects)==3 and sum(len(a['states']) for a in objects)==8
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/entry-interior/assembly.json','preview/entry.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='bacc4ad244c4ab28c0cb358b9808d5c1fcc5eea2'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/entry-2026-12-12.mjs','scripts/entry-scene.mjs','tests/entry.test.js','scripts/entry-browser-check.py','scripts/entry-interior-check.py','scripts/entry-room-check.py','scripts/entry-regeneration-check.py','scripts/entry-smoke-check.py','scripts/entry-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-13 04:00 KST','base':base,'accepted':3,'targetShortfall':7,'reason':'Three missing dirt/wet/boot-removal entry configurations; shoe storage, drying, bench and umbrella functions reused, no filler.','independent':335,'registrations':354,'newSizeBins':{'small':0,'medium':0,'large':3},'sceneInstances':14,'reusedSourceIds':9,'reusedInstances':11,'supportRelations':3,'reachablePoses':8,'tests':{'fullPassed':passed,'fullFailed':failed,'entryTestsIncluded':9,'catalogRegistrations':354,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':9,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/entry-visual-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/entry-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':9,'preservedPriorSources':len(prior)}))
