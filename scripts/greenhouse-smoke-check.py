"""Run unchanged upstream --smoke using the installed system Chromium.
The selected environment has system Chromium rather than Playwright's bundled browser.
"""
import contextlib,io,json,runpy,shutil,sys
from pathlib import Path
from playwright.sync_api import BrowserType
ROOT=Path(__file__).resolve().parents[1]
launch=BrowserType.launch
browser=shutil.which('chromium')
if not browser:raise RuntimeError('System Chromium unavailable')
def system_launch(self,*args,**kwargs):
 kwargs.setdefault('executable_path',browser)
 kwargs['args']=[*kwargs.get('args',[]),'--enable-unsafe-swiftshader','--use-angle=swiftshader']
 return launch(self,*args,**kwargs)
BrowserType.launch=system_launch
sys.argv=['scripts/interior-browser-check.py','--bundle',str(ROOT/'dist/interior'),'--smoke','--out',str(ROOT/'docs/screenshots/greenhouse-2026-12-04/smoke')]
output=io.StringIO()
try:
 with contextlib.redirect_stdout(output):runpy.run_path(str(ROOT/'scripts/interior-browser-check.py'),run_name='__main__')
finally:
 BrowserType.launch=launch
 print(output.getvalue(),end='')
summary=json.loads(output.getvalue().strip().splitlines()[-1]);assert summary['mode']=='smoke'
summary['browser']='installed system Chromium; SwiftShader headless'
summary['upstreamScriptUnmodified']=True
(ROOT/'docs/greenhouse-smoke-result.json').write_text(json.dumps(summary,indent=2)+'\n')
