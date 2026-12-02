"""Verify data-driven room membership through the actual interior add-list UI."""
import os,shutil,json
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/screenshots/packing-2026-12-02';OUT.mkdir(parents=True,exist_ok=True)
ids=['packing-lift-table','packing-paper-dispenser','packing-case-sealer','packing-strapper','packing-floor-scale','packing-pallet-truck'];checks=[];errors=[]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/dist/preview/interior.html#seed=packing-2026-12-02');page.wait_for_function('document.documentElement.dataset.ready === "true"',timeout=90000)
  page.locator('[data-command="add"]').click();page.locator('#search').fill('packing-')
  for room in ['shop','workshop']:
   page.locator(f'#chips [data-room="{room}"]').click()
   for id in ids:assert page.locator(f'#items [data-asset="{id}"]').is_visible(),(room,id)
   assert page.locator('#items li:visible').count()==6
   page.screenshot(path=str(OUT/f'interior-filter-{room}.png'));checks.append(room+': all six new sources visible under matching chip')
  page.locator('#chips [data-room="bedroom"]').click();assert page.locator('#items li:visible').count()==0;checks.append('bedroom: no packing sources, negative room filter verified')
  page.locator('#chips [data-room="shop"]').click();before=page.evaluate('window.__interior.state().instances');page.locator('#items [data-asset="packing-lift-table"]').click()
  selected=page.evaluate('window.__interior.instance(window.__interior.state().selected)');assert selected['assetId']=='packing-lift-table' and selected['scale']==[1,1,1];assert page.evaluate('window.__interior.state().instances')==before+1
  page.screenshot(path=str(OUT/'interior-added-lift.png'));checks.append('shop add-list click creates selected unit-scale lift table')
  assert not errors,errors;browser.close()
finally:server.shutdown();server.server_close()
(ROOT/'docs/packing-interior-result.json').write_text(json.dumps({'route':'/preview/interior.html','checks':checks,'assetIds':ids,'errors':errors,'scope':'Local built UI only. No publication or laboratory edits. Upstream interior canvas uses its existing WebGL renderer; batch preview remains SVG.'},indent=2)+'\n');print(json.dumps({'checks':len(checks),'errors':errors}))
