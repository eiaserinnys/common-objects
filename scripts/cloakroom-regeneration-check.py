"""Verify that batch regeneration preserves existing interior hints in an isolated copy."""
from pathlib import Path
import tempfile,shutil,subprocess,json
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='cloakroom-rebuild-') as tmp:
 dest=Path(tmp)
 shutil.copytree(root/'renderer',dest/'renderer')
 (dest/'scripts/batches').mkdir(parents=True)
 shutil.copy(root/'scripts/batches/cloakroom-2026-12-03.mjs',dest/'scripts/batches')
 shutil.copy(root/'package.json',dest/'package.json')
 (dest/'assets').mkdir()
 shutil.copy(root/'assets/catalog.json',dest/'assets/catalog.json')
 for source in root.glob('assets/cloakroom-*/asset.json'):
  shutil.copytree(source.parent,dest/'assets'/source.parent.name)
 target=dest/'assets/cloakroom-cabinet/asset.json'
 asset=json.loads(target.read_text());asset['interior']['rooms']=['bedroom']
 target.write_text(json.dumps(asset))
 subprocess.run(['node','scripts/batches/cloakroom-2026-12-03.mjs'],cwd=dest,check=True,stdout=subprocess.DEVNULL)
 assert json.loads(target.read_text())['interior']==asset['interior']
 result={'isolatedRegeneration':True,'preservedExistingRooms':['bedroom'],'sourceAssetsUnmodified':True}
 (root/'docs/cloakroom-regeneration-result.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result))
