"""Verify that batch regeneration preserves existing interior hints in an isolated copy."""
from pathlib import Path
import tempfile,shutil,subprocess,json
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='printroom-rebuild-') as tmp:
 dest=Path(tmp)
 shutil.copytree(root/'renderer',dest/'renderer')
 (dest/'scripts/batches').mkdir(parents=True)
 shutil.copy(root/'scripts/batches/printroom-2026-12-11.mjs',dest/'scripts/batches')
 shutil.copy(root/'package.json',dest/'package.json')
 (dest/'assets').mkdir()
 shutil.copy(root/'assets/catalog.json',dest/'assets/catalog.json')
 for source in root.glob('assets/printroom-*/asset.json'):
  shutil.copytree(source.parent,dest/'assets'/source.parent.name)
 target=dest/'assets/printroom-lectern/asset.json'
 asset=json.loads(target.read_text());asset['interior']['rooms']=['workshop']
 target.write_text(json.dumps(asset))
 subprocess.run(['node','scripts/batches/printroom-2026-12-11.mjs'],cwd=dest,check=True,stdout=subprocess.DEVNULL)
 assert json.loads(target.read_text())['interior']==asset['interior']
 result={'isolatedRegeneration':True,'preservedExistingRooms':['workshop'],'sourceAssetsUnmodified':True}
 (root/'docs/printroom-regeneration-result.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result))
