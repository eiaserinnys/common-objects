"""Four actual-preview room views: walls must occlude from the rear, not disappear."""
import os,shutil,json
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/screenshots/greenhouse-2026-12-04'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start();errors=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/dist/preview/greenhouse.html');page.wait_for_function('document.documentElement.dataset.ready === "true"')
  page.locator('#save').click();initial=page.evaluate('localStorage.getItem("common-objects.greenhouse.v1")');assert len(json.loads(initial)['instances'])==17
  page.locator('#zoom').evaluate('(e)=>{e.value=14;e.dispatchEvent(new Event("input"))}')
  drawings=[]
  for angle in [0,90,180,270]:
   drawings.append(page.locator('#scene').inner_html());page.locator('#scene').screenshot(path=str(OUT/f'room-{angle}.png'));r=page.locator('#scene').bounding_box();page.mouse.move(r['x']+150,r['y']+180);page.mouse.down();page.mouse.move(r['x']+307.0796327,r['y']+180,steps=3);page.mouse.up()
  page.locator('#save').click();assert page.evaluate('localStorage.getItem("common-objects.greenhouse.v1")')==initial;assert len(set(drawings))==4;assert not errors
  browser.close()
finally:server.shutdown();server.server_close()
(ROOT/'docs/greenhouse-room-result.json').write_text(json.dumps({'views':[0,90,180,270],'instances':17,'cameraDistance':14,'cameraOnlyPreservesScene':True,'browserErrors':errors,'note':'Opaque wall occlusion expected from outside; rear wall only defines cutaway, not complete building envelope.'},indent=2)+'\n')
