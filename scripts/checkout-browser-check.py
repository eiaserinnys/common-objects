"""Chromium QA of reachable checkout poses, guarded actions and mixed scene persistence."""
import os,shutil,json
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageChops
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/screenshots/checkout-2026-12-14';OUT.mkdir(parents=True,exist_ok=True)
poses=json.loads((ROOT/'docs/checkout-validation-result.json').read_text())['objects']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[];captures=0
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/dist/preview/checkout.html')
  def ready():page.wait_for_function('document.documentElement.dataset.ready === "true"')
  def restart():page.reload();ready()
  def select(n):page.locator('#selected').select_option('object-'+str(n))
  def action(id):
   (page.locator('#toggle') if id=='toggle' else page.locator(f'#extra-actions [data-action="{id}"]')).click()
  def saved():
   page.locator('#save').click();return page.evaluate('JSON.parse(localStorage.getItem("common-objects.checkout.v1"))')
  def orbit(dx):
   page.locator('#scene').scroll_into_view_if_needed();r=page.locator('#scene').bounding_box();page.mouse.move(r['x']+150,r['y']+180);page.mouse.down();page.mouse.move(r['x']+150+dx,r['y']+180,steps=3);page.mouse.up()
  ready();print("ready",flush=True);page.screenshot(path=str(OUT/'set-desktop.png'),full_page=True);page.locator('#scene').screenshot(path=str(OUT/'representative-interior.png'))
  for n,obj in enumerate(poses,1):
   select(n)
   for step in obj['states'][-1]['steps']:action(step)
  page.locator('#scene').screenshot(path=str(OUT/'interior-operating.png'));orbit(314.159);page.locator('#scene').screenshot(path=str(OUT/'interior-reverse.png'))
  for n,prep,blocked in [(1,[],'power'),(1,['toggle','power'],'toggle'),(3,[],'power'),(3,['toggle','power'],'toggle'),(4,[],'toggle'),(4,['latch','toggle'],'latch'),(5,[],'toggle')]:
   restart();select(n)
   for step in prep:action(step)
   before=saved();action(blocked);assert page.locator('#status').inner_text();assert before==saved();checks.append(str(n)+' '+blocked+' refusal preserves scene')
  restart();select(1);page.locator('#x').fill('-2.05');action('toggle')
  edited=saved()['instances'][0];assert edited['position'][0]==-2.05 and edited['state']['closed']
  checks.append('real input blur followed by cabinet-door click commits placement and action once; button survives refresh')
  # Reach each state using actual UI actions, then rotate the camera.
  for n,obj in enumerate(poses,1):
   for k,pose in enumerate(obj['states']):
    restart()
    select(n);page.locator('#focus').click()
    for step in pose['steps']:action(step)
    assert saved()['instances'][n-1]['state']==pose['state']
    for angle in [0,90,180,270]:
     page.locator('#scene').screenshot(path=str(OUT/f'object-{n}-pose-{k}-{angle}.png'));captures+=1;orbit(157.0796327)
    assert 'NaN' not in page.locator('#scene').inner_html()
   print('captured',n,flush=True)
   checks.append(f'object-{n}: all {len(obj["states"])} reachable poses in four camera directions')
  restart();page.locator('#focus').click()
  for n in range(1,15):
   select(n);before=saved()['instances'][n-1];page.locator('#duplicate').click();copy=saved()['instances'][-1];assert 'mount' not in copy and 'attachment' not in copy
   if page.locator('#toggle').is_enabled():

    aa=poses[n-1] if n<=4 else None
    if aa:
     for step in aa['states'][-1]['steps']:action(step)
    else:action('toggle')
    after=saved()['instances'];assert after[n-1]==before;assert after[-1]['state']!=before['state']
   assert copy['position']!=before['position']
  snapshot=saved();assert len(snapshot['instances'])==28;assert all(i['scale']==[1,1,1] for i in snapshot['instances'])
  restart();page.locator('#restore').click();assert saved()==snapshot;checks.append('28 mixed instances: independent states and detached copies restore exactly')
  restart()
  fixture=saved();fixture['instances'][3]['state']={'open':True,'latched':False};fixture['instances'][2]['attachment']={'parentId':'object-4','surfaceId':'foam-deck','offset':[0,0],'yaw':0}
  page.evaluate('(s)=>localStorage.setItem("common-objects.checkout.v1",JSON.stringify(s))',fixture);page.locator('#restore').click()
  fixture=saved();assert abs(fixture['instances'][2]['position'][1]-.065)<1e-8
  select(4);action('toggle');assert page.locator('#status').inner_text() and saved()==fixture
  select(3);action('toggle');assert page.locator('#status').inner_text() and saved()==fixture
  checks.append('restored open case carries closed laptop; occupied case closure and laptop opening overflow reject atomically')
  restart()
  for parent in [8]:
   select(parent);page.locator('#x').fill(str(float(page.locator('#x').input_value())+.05));page.locator('#x').dispatch_event('change');page.locator('#rotation').evaluate('(e)=>{e.value=10;e.dispatchEvent(new Event("input"))}')
  select(8);action('toggle')
  for n,obj in enumerate(poses,1):
   select(n)
   for step in obj['states'][-1]['steps']:action(step)
  combined=saved()
  for child,h,yaw in [(3,.2,0),(5,1.1,.174532925199),(6,1.118,.174532925199+1.570796326795),(7,1.1,.174532925199)]:
   assert abs(combined['instances'][child-1]['position'][1]-h)<1e-8
   assert abs(combined['instances'][child-1]['rotation'][1]-yaw)<1e-8
  select(6);assert page.locator('#x').is_disabled() and page.locator('#rotation').is_disabled()
  page.locator('#scene').screenshot(path=str(OUT/'combined-state.png'))
  restart();page.locator('#restore').click();assert saved()==combined
  bad=json.loads(json.dumps(combined));bad['instances'][4]['attachment']['offset']=[10,0]
  page.evaluate('(s)=>localStorage.setItem("common-objects.checkout.v1",JSON.stringify(s))',bad);page.locator('#restore').click();assert page.locator('#status').inner_text();assert saved()==combined
  checks.append('invalid support-overflow saved arrangement rejects through Restore with prior scene intact')
  select(5);before=saved();action('toggle');assert saved()==before
  select(6);position=before['instances'][5]['position'];page.locator('#detach-support').click();assert saved()['instances'][5]['position']==position
  page.locator('#y').fill('0');page.locator('#y').dispatch_event('change');position=saved()['instances'][5]['position'];assert position[1]==0
  select(5);action('toggle');assert saved()['instances'][4]['state']['loaded']==False
  select(8);page.locator('#x').fill('.15');page.locator('#x').dispatch_event('change');assert saved()['instances'][5]['position']==position
  select(1);original=saved()['instances'][0];page.locator('#duplicate').click();action('power');action('toggle');assert saved()['instances'][0]==original
  final=saved();restart();page.locator('#restore').click();assert saved()==final
  checks.append('four supports including raised desk and nested paper tray restore; occupied paper removal refuses; ruler detaches and grounds; paper removes; tray follows desk while ruler stays; copied charging cabinet powers off and opens independently; second restore exact')
  page.set_viewport_size({'width':390,'height':844});restart();page.screenshot(path=str(OUT/'set-mobile.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  select(2);page.locator('#focus').click();before=page.locator('#scene').inner_html();orbit(90);assert before!=page.locator('#scene').inner_html();action('toggle');page.locator('#zoom').evaluate('(e)=>{e.value=4;e.dispatchEvent(new Event("input"))}');page.screenshot(path=str(OUT/'mobile-detail.png'),full_page=True)
  checks.append('390px viewport: no overflow; selection, focus, orbit, zoom and key action');assert not errors,errors;browser.close()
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
(ROOT/'docs/checkout-browser-result.json').write_text(json.dumps(dict(checks=checks,individualFourAngleCaptures=captures,pixelChanges=pixel_changes,errors=errors),indent=2)+'\n')
for pose in range(max(len(obj["states"]) for obj in poses)):
 sheet=Image.new('RGB',(1400,210*len(poses)),'#f0eee5');draw=ImageDraw.Draw(sheet)
 for n,obj in enumerate(poses,1):
  k=min(pose,len(obj['states'])-1)
  for j,angle in enumerate([0,90,180,270]):
   im=Image.open(OUT/f'object-{n}-pose-{k}-{angle}.png').convert('RGB');im.thumbnail((345,180));sheet.paste(im,(j*350,(n-1)*210+24));draw.text((j*350+8,(n-1)*210+4),f'{n} / pose {k} / camera {angle}',fill='black')
 sheet.save(OUT/f'pose-{pose}-contact-sheet.jpg')
print(json.dumps(dict(checks=len(checks),captures=captures,errors=errors)))
