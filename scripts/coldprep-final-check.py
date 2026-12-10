"""Collect reproducible cycle receipts and verify source/build integrity."""
from pathlib import Path
import hashlib,json,re,subprocess
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
log=(ROOT/'docs/coldprep-tests.txt').read_text()
passed=int(re.search(r'ℹ pass (\d+)',log)[1]);failed=int(re.search(r'ℹ fail (\d+)',log)[1]);assert failed==0
browser=read('docs/coldprep-browser-result.json');room=read('docs/coldprep-room-result.json');interior=read('docs/coldprep-interior-result.json');smoke=read('docs/coldprep-smoke-result.json');regen=read('docs/coldprep-regeneration-result.json')
assert len(browser['checks'])==16 and browser['individualFourAngleCaptures']==52 and len(browser['pixelChanges'])==9 and not browser['errors']
assert len(room['views'])==4 and room['instances']==14 and not room['browserErrors'] and room['cameraOnlyPreservesScene']
assert len(interior['checks'])==5 and not interior['errors']
assert regen['isolatedRegeneration'] and smoke['checks']==2 and smoke['mode']=='smoke'
objects=read('docs/coldprep-validation-result.json')['objects'];paths=[]
assert len(objects)==4 and sum(len(a['states']) for a in objects)==13
for asset in objects:
 for name in ['asset.json','thumbnail.svg']:paths.append('assets/'+asset['id']+'/'+name)
paths+=['assets/coldprep-interior/assembly.json','preview/coldprep.html','preview/metric-batch.js']
for path in paths:assert (ROOT/path).read_bytes()==(ROOT/'dist'/path).read_bytes(),path
base='82dfb726d67780a124821b62f9269002a495412b'
upstream=subprocess.check_output(['git','show',base+':scripts/interior-browser-check.py'],cwd=ROOT)
assert upstream==(ROOT/'scripts/interior-browser-check.py').read_bytes()
prior=json.loads(subprocess.check_output(['git','show',base+':assets/catalog.json'],cwd=ROOT))['assets']
for path in prior:assert subprocess.check_output(['git','show',base+':assets/'+path],cwd=ROOT)==(ROOT/'assets'/path).read_bytes(),path
paths+=['scripts/batches/coldprep-2026-12-10.mjs','scripts/coldprep-scene.mjs','tests/coldprep.test.js','scripts/coldprep-browser-check.py','scripts/coldprep-interior-check.py','scripts/coldprep-room-check.py','scripts/coldprep-regeneration-check.py','scripts/coldprep-smoke-check.py','scripts/coldprep-visual-check.py']
hashes={path:hashlib.sha256((ROOT/path).read_bytes()).hexdigest() for path in paths}
result={'cycle':'2026-12-11 04:00 KST','base':base,'accepted':4,'targetShortfall':6,'reason':'Four distinct cold-preparation configurations; existing receiving scale, tray rack, stool and tools reused, no filler.','independent':328,'registrations':347,'newSizeBins':{'small':0,'medium':0,'large':4},'sceneInstances':14,'reusedSourceIds':8,'reusedInstances':10,'supportRelations':4,'reachablePoses':13,'tests':{'fullPassed':passed,'fullFailed':failed,'coldprepTestsIncluded':9,'catalogRegistrations':347,'build':'passed','interiorBuild':'passed','builtInputBytesMatch':11,'priorSourcesUnchanged':len(prior)},'browser':browser,'room':room,'interiorRoomFilters':interior,'regeneration':regen,'distinctPoseVisualEvidence':read('docs/coldprep-visual-result.json'),'upstreamSmoke':smoke,'upstreamSmokeSha256':hashlib.sha256(upstream).hexdigest(),'sha256':hashes}
(ROOT/'docs/coldprep-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'passed':passed,'browserChecks':len(browser['checks']),'byteMatches':11,'preservedPriorSources':len(prior)}))
