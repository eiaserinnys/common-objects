"""Chromium QA of reachable guest poses, guarded actions and mixed scene persistence."""
import os,shutil,json
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageChops
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/screenshots/guest-2026-12-15';OUT.mkdir(parents=True,exist_ok=True)
poses=json.loads((ROOT/'docs/guest-validation-result.json').read_text())['objects']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[];captures=0
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/dist/preview/guest.html')
  def ready():page.wait_for_function('document.documentElement.dataset.ready === "true"')
  def restart():page.reload();ready()
  def select(n):page.locator('#selected').select_option('object-'+str(n))
  def action(id):
   (page.locator('#toggle') if id=='toggle' else page.locator(f'#extra-actions [data-action="{id}"]')).click()
  def saved():
   page.locator('#save').click();return page.evaluate('JSON.parse(localStorage.getItem("common-objects.guest.v1"))')
  def orbit(dx):
   page.locator('#scene').scroll_into_view_if_needed();r=page.locator('#scene').bounding_box();page.mouse.move(r['x']+150,r['y']+180);page.mouse.down();page.mouse.move(r['x']+150+dx,r['y']+180,steps=3);page.mouse.up()
  ready();page.screenshot(path=str(OUT/'set-desktop.png'),full_page=True);page.locator('#scene').screenshot(path=str(OUT/'representative-interior.png'))
  select(1);action('toggle');page.locator('#scene').screenshot(path=str(OUT/'interior-operating.png'));orbit(314.159);page.locator('#scene').screenshot(path=str(OUT/'interior-reverse.png'))
  for n in [2,3]:
   restart();select(n);before=saved();action('toggle');assert page.locator('#status').inner_text();assert saved()==before;checks.append(f'{n} occupied support removal refuses atomically')
  for n,obj in enumerate(poses,1):
   for k,pose in enumerate(obj['states']):
    restart()
    # Move children to floor through user-facing detach, so the writing leaf can close.
    select(3);page.locator('#detach-support').click();page.locator('#y').fill('0');page.locator('#y').dispatch_event('change')
    select(n);page.locator('#focus').click()
    if saved()['instances'][n-1]['state']!=pose['state']:action('toggle')
    assert saved()['instances'][n-1]['state']==pose['state']
    for angle in [0,90,180,270]:
     page.locator('#scene').screenshot(path=str(OUT/f'object-{n}-pose-{k}-{angle}.png'));captures+=1;orbit(157.0796327)
   checks.append(f'{n} all states four directions')
  restart()
  for n in range(1,15):
   select(n);before=saved()['instances'][n-1];page.locator('#duplicate').click();copy=saved()['instances'][-1];assert 'attachment' not in copy
   if page.locator('#toggle').is_enabled():
    action('toggle');assert saved()['instances'][n-1]==before;assert saved()['instances'][-1]['state']!=before['state']
  snap=saved();assert len(snap['instances'])==28
  restart();page.locator('#restore').click();assert saved()==snap;checks.append('28 independent mixed copies restore exactly')
  restart();select(2);page.locator('#x').fill('1.10');page.locator('#x').dispatch_event('change');page.locator('#rotation').evaluate('(e)=>{e.value=10;e.dispatchEvent(new Event("input"))}')
  select(1);action('toggle');combined=saved()
  for n,h in [(2,.77),(3,.788),(4,1.34)]:assert abs(combined['instances'][n]['position'][1]-h)<1e-8
  page.locator('#scene').screenshot(path=str(OUT/'combined-state.png'));restart();page.locator('#restore').click();assert saved()==combined;checks.append('deployed bed, moved rotated desk and three nested bindings restore exactly')
  bad=json.loads(json.dumps(combined));bad['instances'][2]['attachment']['offset']=[10,0]
  page.evaluate('(s)=>localStorage.setItem("common-objects.guest.v1",JSON.stringify(s))',bad);page.locator('#restore').click();assert page.locator('#status').inner_text();assert saved()==combined;checks.append('corrupt support overflow rejected without changing prior scene')
  select(3);page.locator('#detach-support').click();page.locator('#y').fill('0');page.locator('#y').dispatch_event('change');tray=saved()['instances'][2]['position'];select(2);action('toggle');assert not saved()['instances'][1]['state']['open'];assert saved()['instances'][2]['position']==tray;assert abs(saved()['instances'][3]['position'][1]-.018)<1e-8
  final=saved();restart();page.locator('#restore').click();assert saved()==final;checks.append('detached tray carries ruler to floor; desk closes; upper lamp stays; exact second restore')
  page.set_viewport_size({'width':390,'height':844});restart();page.screenshot(path=str(OUT/'set-mobile.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  select(1);page.locator('#focus').click();before=page.locator('#scene').inner_html();orbit(90);assert before!=page.locator('#scene').inner_html();action('toggle');page.locator('#zoom').evaluate('(e)=>{e.value=6;e.dispatchEvent(new Event("input"))}');page.screenshot(path=str(OUT/'mobile-detail.png'),full_page=True);checks.append('390px selection focus orbit zoom action without overflow');assert not errors;browser.close()
finally:server.shutdown();server.server_close()
pixel_changes=[]
for n,obj in enumerate(poses,1):
 for pose in range(1,len(obj['states'])):
  counts=[]
  for angle in [0,90,180,270]:
   a=Image.open(OUT/f'object-{n}-pose-0-{angle}.png').convert('RGB');b=Image.open(OUT/f'object-{n}-pose-{pose}-{angle}.png').convert('RGB')
   delta=ImageChops.difference(a,b);counts.append(sum(1 for px in delta.getdata() if max(px)>8))
  assert max(counts)>0,(obj['id'],pose,'no visible change')
  pixel_changes.append(dict(id=obj['id'],pose=pose,changedPixelsByCamera=counts))
(ROOT/'docs/guest-browser-result.json').write_text(json.dumps(dict(checks=checks,individualFourAngleCaptures=captures,pixelChanges=pixel_changes,errors=errors),indent=2)+'\n')
for pose in range(max(len(obj["states"]) for obj in poses)):
 sheet=Image.new('RGB',(1400,210*len(poses)),'#f0eee5');draw=ImageDraw.Draw(sheet)
 for n,obj in enumerate(poses,1):
  k=min(pose,len(obj['states'])-1)
  for j,angle in enumerate([0,90,180,270]):
   im=Image.open(OUT/f'object-{n}-pose-{k}-{angle}.png').convert('RGB');im.thumbnail((345,180));sheet.paste(im,(j*350,(n-1)*210+24));draw.text((j*350+8,(n-1)*210+4),f'{n} / pose {k} / camera {angle}',fill='black')
 sheet.save(OUT/f'pose-{pose}-contact-sheet.jpg')
print(json.dumps(dict(checks=len(checks),captures=captures,errors=errors)))
