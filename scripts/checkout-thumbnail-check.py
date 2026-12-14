"""Render actual 480x360 SVG thumbnails and record the skill's SVG/PNG byte comparison."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image
import json,shutil,re
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/screenshots/checkout-2026-12-14';OUT.mkdir(exist_ok=True,parents=True)
def merged_bytes(svg):
 source=svg.read_text();prev=None;out=[];end=0
 for m in re.finditer(r'<path d="([^"]+)"([^>]*)/>',source):
  if m.start()!=end:
   if prev:out.append('<path d="'+prev[0]+'"'+prev[1]+'/>');prev=None
   out.append(source[end:m.start()])
  if prev and prev[1]==m[2]:prev=(prev[0]+m[1],prev[1])
  else:
   if prev:out.append('<path d="'+prev[0]+'"'+prev[1]+'/>')
   prev=(m[1],m[2])
  end=m.end()
 if prev:out.append('<path d="'+prev[0]+'"'+prev[1]+'/>')
 out.append(source[end:]);return len(''.join(out).encode())
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start();results=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':480,'height':360})
  for id in ['checkout-cabinet','checkout-reel','checkout-laptop','checkout-case']:
   page.goto(f'http://127.0.0.1:{server.server_port}/assets/{id}/thumbnail.svg');page.screenshot(path=str(OUT/(id+'-thumbnail.png')))
   png=OUT/(id+'-thumbnail.png');assert Image.open(png).size==(480,360)
   svg=ROOT/'assets'/id/'thumbnail.svg';results.append({'id':id,'dimensions':[480,360],'svgBytes':svg.stat().st_size,'pngBytes':png.stat().st_size,'withinSkillBudget':svg.stat().st_size<=png.stat().st_size,'consecutivePathMergeCandidateBytes':merged_bytes(svg),'candidateStillOverBudget':merged_bytes(svg)>png.stat().st_size})
  browser.close()
finally:server.shutdown();server.server_close()
(ROOT/'docs/checkout-thumbnail-result.json').write_text(json.dumps({'thumbnails':results,'scope':'Actual matching-size browser exports. Existing polygon SVG projection contract retained; any over-budget thumbnail is disclosed, not passed. Consecutive same-style path merging is evaluated without changing canonical thumbnails.'},indent=2)+'\n');print(json.dumps(results))
