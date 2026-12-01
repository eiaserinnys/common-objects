"""Chromium QA of reachable reading poses, guarded actions and mixed scene persistence."""
import os,shutil,json
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageChops
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/screenshots/reading-2026-12-01';OUT.mkdir(parents=True,exist_ok=True)
poses=json.loads((ROOT/'docs/reading-validation-result.json').read_text())['objects']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[];captures=0
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/dist/preview/reading.html')
  def ready():page.wait_for_function('document.documentElement.dataset.ready === "true"')
  def restart():page.reload();ready()
  def select(n):page.locator('#selected').select_option('object-'+str(n))
  def action(id):
   (page.locator('#toggle') if id=='toggle' else page.locator(f'#extra-actions [data-action="{id}"]')).click()
  def saved():
   page.locator('#save').click();return page.evaluate('JSON.parse(localStorage.getItem("common-objects.reading.v1"))')
  def orbit(dx):
   page.locator('#scene').scroll_into_view_if_needed();r=page.locator('#scene').bounding_box();page.mouse.move(r['x']+150,r['y']+180);page.mouse.down();page.mouse.move(r['x']+150+dx,r['y']+180,steps=3);page.mouse.up()
  ready();print("ready",flush=True);page.screenshot(path=str(OUT/'set-desktop.png'),full_page=True);page.locator('#scene').screenshot(path=str(OUT/'representative-interior.png'))
  select(9);page.locator('#detach-support').click();page.locator('#y').fill('0');page.locator('#y').dispatch_event('change')
  for n,obj in enumerate(poses,1):
   select(n)
   for step in obj['states'][-1]['steps']:action(step)
  page.locator('#scene').screenshot(path=str(OUT/'interior-operating.png'));orbit(314.159);page.locator('#scene').screenshot(path=str(OUT/'interior-reverse.png'))
  for n,prep,blocked in [(3,[],'capture'),(3,['toggle','capture'],'toggle'),(4,[],'advance'),(4,['toggle','advance'],'toggle'),(6,[],'toggle')]:
   restart();select(n)
   for step in prep:action(step)
   before=saved();action(blocked);assert page.locator('#status').inner_text();assert before==saved();checks.append(str(n)+' '+blocked+' refusal preserves scene')
  # Reach each state using actual UI actions, then rotate the camera (including brake-locked poses).
  for n,obj in enumerate(poses,1):
   for k,pose in enumerate(obj['states']):
    restart()
    if n==6:select(9);page.locator('#detach-support').click()
    select(n);page.locator('#focus').click()
    for step in pose['steps']:action(step)
    assert saved()['instances'][n-1]['state']==pose['state']
    for angle in [0,90,180,270]:
     page.locator('#scene').screenshot(path=str(OUT/f'object-{n}-pose-{k}-{angle}.png'));captures+=1;orbit(157.0796327)
    assert 'NaN' not in page.locator('#scene').inner_html()
   print('captured',n,flush=True)
   checks.append(f'object-{n}: all {len(obj["states"])} reachable poses in four camera directions')
  restart();page.locator('#focus').click()
  for n in range(1,19):
   select(n);before=saved()['instances'][n-1];page.locator('#duplicate').click();copy=saved()['instances'][-1];assert 'mount' not in copy and 'attachment' not in copy
   if page.locator('#toggle').is_enabled():

    aa=poses[n-1] if n<=6 else None
    if aa:
     for step in aa['states'][-1]['steps']:action(step)
    else:action('toggle')
    after=saved()['instances'];assert after[n-1]==before;assert after[-1]['state']!=before['state']
   assert copy['position']!=before['position']
  snapshot=saved();assert len(snapshot['instances'])==36;assert all(i['scale']==[1,1,1] for i in snapshot['instances'])
  restart();page.locator('#restore').click();assert saved()==snapshot;checks.append('36 mixed instances: independent states and detached copies restore exactly')
  restart()
  for parent in [1,2,6,7,13]:
   select(parent);page.locator('#x').fill(str(float(page.locator('#x').input_value())+.05));page.locator('#x').dispatch_event('change');page.locator('#rotation').evaluate('(e)=>{e.value=10;e.dispatchEvent(new Event("input"))}')
  for n,steps in [(2,['toggle']),(3,['toggle','capture']),(4,['toggle','advance']),(5,['toggle'])]:
   select(n)
   for step in steps:action(step)
  combined=saved()
  for child,h in [(3,.75),(4,.92),(8,.92),(9,.9075),(10,.105),(17,.75),(18,.5025)]:
   assert abs(combined['instances'][child-1]['position'][1]-h)<1e-8
   assert abs(combined['instances'][child-1]['rotation'][1]-.174532925199)<1e-8
  select(2);assert page.locator('#x').is_disabled() and page.locator('#rotation').is_disabled()
  page.locator('#scene').screenshot(path=str(OUT/'combined-state.png'))
  restart();page.locator('#restore').click();assert saved()==combined
  bad=json.loads(json.dumps(combined));bad['instances'][2]['attachment']['offset']=[10,0]
  page.evaluate('(s)=>localStorage.setItem("common-objects.reading.v1",JSON.stringify(s))',bad);page.locator('#restore').click();assert page.locator('#status').inner_text();assert saved()==combined
  checks.append('invalid support-overflow saved arrangement rejects through Restore with prior scene intact')
  select(6);before=saved();action('toggle');assert saved()==before
  select(9);position=before['instances'][8]['position'];page.locator('#detach-support').click();assert saved()['instances'][8]['position']==position
  page.locator('#y').fill('0');page.locator('#y').dispatch_event('change');position=saved()['instances'][8]['position'];assert position[1]==0
  select(6);action('toggle');page.locator('#x').fill('-1.5');page.locator('#x').dispatch_event('change');assert saved()['instances'][8]['position']==position
  select(3);original=saved()['instances'][2];page.locator('#duplicate').click();action('capture');action('toggle');assert saved()['instances'][2]==original
  select(2);action('toggle');assert page.locator('#x').is_enabled();page.locator('#x').fill('2.8');page.locator('#x').dispatch_event('change');assert abs(saved()['instances'][9]['position'][0]-2.8)<1e-8
  final=saved();restart();page.locator('#restore').click();assert saved()==final
  checks.append('rotated hosts, seven supported props, trolley brake, scanner and reader restore; occupied stand rejects; grounded ruler stays; copied scanner independent; released moved trolley carries tray; second restore exact')
  page.set_viewport_size({'width':390,'height':844});restart();page.screenshot(path=str(OUT/'set-mobile.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  select(5);page.locator('#focus').click();before=page.locator('#scene').inner_html();orbit(90);assert before!=page.locator('#scene').inner_html();action('toggle');page.locator('#zoom').evaluate('(e)=>{e.value=4;e.dispatchEvent(new Event("input"))}');page.screenshot(path=str(OUT/'mobile-detail.png'),full_page=True)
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
(ROOT/'docs/reading-browser-result.json').write_text(json.dumps(dict(checks=checks,individualFourAngleCaptures=captures,pixelChanges=pixel_changes,errors=errors),indent=2)+'\n')
for pose in range(max(len(obj["states"]) for obj in poses)):
 sheet=Image.new('RGB',(1400,210*len(poses)),'#f0eee5');draw=ImageDraw.Draw(sheet)
 for n,obj in enumerate(poses,1):
  k=min(pose,len(obj['states'])-1)
  for j,angle in enumerate([0,90,180,270]):
   im=Image.open(OUT/f'object-{n}-pose-{k}-{angle}.png').convert('RGB');im.thumbnail((345,180));sheet.paste(im,(j*350,(n-1)*210+24));draw.text((j*350+8,(n-1)*210+4),f'{n} / pose {k} / camera {angle}',fill='black')
 sheet.save(OUT/f'pose-{pose}-contact-sheet.jpg')
print(json.dumps(dict(checks=len(checks),captures=captures,errors=errors)))
