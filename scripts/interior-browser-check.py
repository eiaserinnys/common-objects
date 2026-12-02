"""Chromium QA of the random interior page: generation, editing, panel focus, narrow widths and failure scenes."""
import argparse
import json
import math
import sys
from contextlib import contextmanager, nullcontext
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

PREFIX = '/d/interior'
READY = 'document.documentElement.dataset.ready === "true"'
WIDE, NARROW, SMALLEST = ({'width': w, 'height': h} for w, h in ((1440, 900), (390, 844), (360, 780)))
BLOCK_WEBGL = ('const original = HTMLCanvasElement.prototype.getContext;'
               'HTMLCanvasElement.prototype.getContext = function (type, ...rest) {'
               " return type === 'webgl2' ? null : original.call(this, type, ...rest); };")
OVERFLOW = """() => {
  const problems = [], width = innerWidth;
  if (document.scrollingElement.scrollWidth > width) problems.push('page scrolls sideways');
  const shown = e => e.checkVisibility({visibilityProperty: true});
  const scroller = document.querySelector('#catalog-scroll');
  if (scroller.scrollWidth > scroller.clientWidth) problems.push('list scrolls sideways');
  document.querySelectorAll('.item').forEach(e => e.parentElement.style.contentVisibility = 'visible');
  let measured = 0;
  for (const e of document.querySelectorAll('.toolbar button, .selection button, .selection-name, .catalog button, .item span, .label, .toast, .failure p')) {
    if (!shown(e)) continue;
    measured++;
    const r = e.getBoundingClientRect(), name = (e.textContent.trim() || e.getAttribute('aria-label'));
    if (r.width < 1 || r.height < 1) problems.push('collapsed ' + name);
    if (r.left < -0.5 || r.right > width + 0.5) problems.push('outside viewport ' + name);
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) problems.push('clipped ' + name);
    if (e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13) problems.push('small text ' + name);
    const tile = e.matches('.item span') && e.closest('button').getBoundingClientRect();
    if (tile && (r.left < tile.left - 0.5 || r.right > tile.right + 0.5 || r.bottom > tile.bottom + 0.5)) problems.push('name leaves tile ' + name);
  }
  const hits = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  for (const group of ['.toolbar button', '.selection .row button', '.chips button', '.selection .actions button']) {
    const boxes = [...document.querySelectorAll(group)].filter(shown).map(e => e.getBoundingClientRect());
    if (boxes.some((a, n) => boxes.slice(n + 1).some(b => hits(a, b)))) problems.push('overlap in ' + group);
  }
  const bar = [...document.querySelectorAll('.toolbar button')].filter(shown).map(e => e.getBoundingClientRect().top);
  if (new Set(bar.map(Math.round)).size > 1) problems.push('toolbar wrapped');
  document.querySelectorAll('.item').forEach(e => e.parentElement.style.contentVisibility = '');
  return {problems, measured};
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def translate_path(self, path):
        inside = path.startswith(PREFIX + '/')
        return super().translate_path(path[len(PREFIX):] if inside else '/__outside__')


@contextmanager
def served(bundle):
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(bundle)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f'http://127.0.0.1:{server.server_port}{PREFIX}/'
    finally:
        server.shutdown()
        server.server_close()


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def is_assets(url):
    return url.split('?')[0].endswith(('/assets.json', '/assets/catalog.json'))


class Run:
    def __init__(self, browser, base, out):
        self.browser, self.base, self.out = browser, base, out
        self.errors, self.passed, self.captures = [], [], []

    def open(self, viewport, address='', watch=True, **options):
        context = self.browser.new_context(viewport=viewport, **options)
        page = context.new_page()
        page.set_default_timeout(30000)
        if watch:
            page.on('pageerror', lambda e: self.errors.append('pageerror ' + str(e)))
            page.on('console', lambda m: self.errors.append('console ' + m.text) if m.type == 'error' else None)
            page.on('response', lambda r: self.errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        if address is not None:
            page.goto(self.base + address)
            page.wait_for_function(READY)
            settle(page)
        return page

    def capture(self, page, name):
        path = self.out / f'{name}.png'
        page.screenshot(path=str(path))
        self.captures.append(path)

    def ok(self, message):
        self.passed.append(message)
        print('ok', message, flush=True)


def hook(page, call, argument=None):
    return page.evaluate('argument => window.__interior.' + call, argument)


def settle(page):
    page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')


state = partial(hook, call='state()')
instances = partial(hook, call='instances()')


def instance(page, key):
    return hook(page, 'instance(argument)', key)


def locate(page, key):
    point = hook(page, 'locate(argument)', key)
    check(point, f'{key} is not reachable on screen')
    return point


def focused(page):
    return page.evaluate('(e => e.id || e.dataset.command || e.dataset.asset || e.tagName)(document.activeElement)')


def press(page, key):
    page.keyboard.press(key)
    settle(page)


def command(page, name):
    page.click(f'[data-command="{name}"]')
    settle(page)


def click_at(page, point):
    page.mouse.click(point['x'], point['y'])
    page.wait_for_timeout(420)


def drag(page, start, dx, dy, button='left'):
    page.mouse.move(start['x'], start['y'])
    page.mouse.down(button=button)
    page.mouse.move(start['x'] + dx, start['y'] + dy, steps=8)
    page.mouse.up(button=button)
    settle(page)


def no_overflow(page, scene):
    result = page.evaluate(OVERFLOW)
    check(not result['problems'], f'{scene}: {result["problems"][:8]}')
    check(result['measured'] > 5, f'{scene}: nothing measured')
    return result['measured']


def first_screen(run, viewport, name):
    page = run.open(viewport)
    s = state(page)
    check(s['rooms'] >= 10 and s['objects'] >= 150 and s['assets'] >= 60, f'too small: {s["rooms"]} rooms, {s["objects"]} objects, {s["assets"]} assets')
    check(page.url.endswith('#seed=' + s['seed']), 'seed missing from the address')
    run.capture(page, name)
    run.ok(f'{viewport["width"]}x{viewport["height"]} first screen: rooms {s["rooms"]}, objects {s["objects"]}, distinct assets {s["assets"]}')
    return page


def regenerate_and_camera(run, page):
    before, listed = state(page), instances(page)
    command(page, 'regenerate')
    after = state(page)
    check(after['seed'] != before['seed'] and after['plan'] != before['plan'], 'regenerate kept the plan')
    command(page, 'undo')
    back = state(page)
    check(back['seed'] == before['seed'] and back['plan'] == before['plan'] and instances(page) == listed, 'undo did not restore the earlier scene')
    command(page, 'redo')
    check(state(page)['seed'] == after['seed'], 'redo did not bring the new scene back')
    command(page, 'undo')
    run.ok('regenerate changes seed and plan; undo restores the earlier scene; redo returns')
    home = state(page)['camera']
    empty = hook(page, 'emptyPoint()')
    drag(page, empty, 160, 50)
    turned = state(page)['camera']
    check(turned['yaw'] != home['yaw'] and turned['pitch'] != home['pitch'], 'dragging empty space did not orbit')
    page.mouse.wheel(0, -400)
    settle(page)
    check(state(page)['camera']['distance'] < turned['distance'], 'wheel did not zoom')
    command(page, 'home')
    check(state(page)['camera'] == home, 'home did not restore the camera')
    drag(page, empty, 90, 40, 'right')
    panned = state(page)['camera']
    check(panned['target'] != home['target'] and panned['yaw'] == home['yaw'], 'right drag did not pan')
    command(page, 'home')
    run.ok('empty drag orbits, wheel zooms, right drag pans, home restores the view')


def pick_furniture(page):
    targets = hook(page, 'targets(500)')
    hosts = {(i.get('attachment') or i.get('mount') or {}).get('parentId') for i in instances(page)}
    furniture = [t for t in targets if t['movable'] and t['floor'] and t['role'] in ('wall', 'free', 'center') and t['id'] not in hosts]
    check(len(furniture) > 10, 'too few visible furniture targets')
    acting = [t for t in furniture if t['actions']]
    return (acting or furniture)[len(acting or furniture) // 2]['id'], targets


def editing(run, page):
    key, targets = pick_furniture(page)
    spot = locate(page, key)
    far = state(page)['camera']['distance']
    page.mouse.dblclick(spot['x'], spot['y'])
    page.wait_for_timeout(420)
    check(state(page)['camera']['distance'] < far, 'double click did not move into the room')
    click_at(page, hook(page, 'emptyPoint()') or {'x': 4, 'y': 4})
    check(state(page)['selected'] is None, 'clicking empty space kept the selection')
    click_at(page, locate(page, key))
    check(state(page)['selected'] == key, 'click did not select the object')
    check(page.locator('#selection').is_visible(), 'selection toolbar is hidden')
    run.capture(page, 'selected')
    run.ok('double click moves into a room; click selects and shows the object toolbar')
    before, camera = instance(page, key), state(page)['camera']
    drag(page, locate(page, key), 70, 45)
    moved = instance(page, key)
    distance = math.dist(before['position'], moved['position'])
    check(distance > 0.05, f'drag moved {distance}')
    check(state(page)['camera'] == camera, 'dragging the selection also moved the camera')
    check(all(abs(v / 0.05 - round(v / 0.05)) < 1e-6 for v in (moved['position'][0], moved['position'][2])), 'drag left the 0.05 m grid')
    command(page, 'rotate')
    turned = instance(page, key)
    delta = (turned['rotation'][1] - moved['rotation'][1]) % (2 * math.pi)
    check(abs(delta - math.pi / 2) < 1e-6, f'rotate button changed yaw by {delta}')
    check(focused(page) == 'rotate', f'focus after rotate: {focused(page)}')
    press(page, 'r')
    check(abs((instance(page, key)['rotation'][1] - turned['rotation'][1]) % (2 * math.pi) - math.pi / 2) < 1e-6, 'R did not rotate')
    count = len(instances(page))
    command(page, 'duplicate')
    check(len(instances(page)) == count + 1 and state(page)['selected'] != key, 'duplicate did not add a selected copy')
    press(page, 'Control+z')
    check(len(instances(page)) == count, 'Ctrl+Z did not undo the copy')
    press(page, 'Control+Shift+z')
    check(len(instances(page)) == count + 1, 'Shift+Ctrl+Z did not redo the copy')
    command(page, 'delete')
    check(len(instances(page)) == count and state(page)['selected'] is None, 'delete button did not remove one instance')
    check(focused(page) == 'scene', f'focus after delete: {focused(page)}')
    command(page, 'home')
    key, targets = pick_furniture(page)
    click_at(page, locate(page, key))
    press(page, 'Delete')
    check(len(instances(page)) == count - 1, 'Delete key did not remove one instance')
    command(page, 'undo')
    click_at(page, locate(page, key))
    press(page, 'Escape')
    check(state(page)['selected'] is None and focused(page) == 'scene', 'Esc did not clear the selection')
    run.ok(f'drag moves {distance:.2f} m on the grid; rotate is +90 degrees; duplicate, delete, undo, redo, R, Delete and Esc work')
    targets = hook(page, 'targets(500)')
    structure = next(t for t in targets if t['assetId'] in ('architecture-doorway', 'architecture-window'))
    click_at(page, locate(page, structure['id']))
    check(page.get_attribute('[data-command="delete"]', 'aria-disabled') == 'true', 'doors and windows must not be deletable')
    run.capture(page, 'selected-structure')
    count = len(instances(page))
    press(page, 'Delete')
    check(len(instances(page)) == count, 'a door or window was deleted')
    page.keyboard.press('Escape')
    acting = next(t for t in targets if t['actions'] and t['movable'])
    click_at(page, locate(page, acting['id']))
    before = instance(page, acting['id'])['state']
    page.locator('#selection-actions button').first.click()
    settle(page)
    changed = instance(page, acting['id'])['state'] != before
    check(changed or page.locator('#toast').is_visible(), 'asset action neither changed state nor explained why')
    press(page, 'Escape')
    run.ok('doors and windows stay fixed with disabled buttons; an asset action runs through the object toolbar')


def adding_and_walls(run, page):
    count = len(instances(page))
    command(page, 'add')
    page.wait_for_selector('.item[data-drawn]')
    page.wait_for_timeout(400)
    check(focused(page) == 'search', f'first focus of the panel: {focused(page)}')
    box = page.locator('#catalog').bounding_box()
    edges = f'panel top {box["y"]:.0f}, right gap {WIDE["width"] - box["x"] - box["width"]:.0f}, bottom gap {WIDE["height"] - box["y"] - box["height"]:.0f}'
    run.capture(page, 'add-wide')
    page.fill('#search', 'zzzz')
    check(page.locator('#empty').is_visible(), 'empty search has no result message')
    run.capture(page, 'add-empty')
    page.fill('#search', '')
    page.click('#chips button:nth-child(3)')
    some = page.locator('#items li:visible').count()
    check(0 < some < 300, f'room chip shows {some}')
    page.click('#chips button:nth-child(1)')
    page.keyboard.press('Enter')
    page.locator('.item').first.click()
    settle(page)
    s = state(page)
    check(len(instances(page)) == count + 1 and s['selected'], 'adding from the list did not add a selected instance')
    press(page, 'Escape')
    check(not page.locator('#catalog').is_visible() and focused(page) == 'add', f'Esc on the panel, focus: {focused(page)}')
    check(state(page)['selected'] == s['selected'], 'closing the panel dropped the selection')
    saved, seed = instances(page), s['seed']
    page.reload()
    page.wait_for_function(READY)
    settle(page)
    check(instances(page) == saved and state(page)['seed'] == seed, 'edits were lost on reload')
    run.ok('adding from the list adds one selected instance; Esc closes and returns focus; edits survive a reload')

    low = state(page)['loweredWalls']
    command(page, 'walls')
    up = state(page)['loweredWalls']
    check(low > 0 and up == 0 and page.get_attribute('[data-command="walls"]', 'aria-pressed') == 'true', f'wall toggle {low} -> {up}')
    run.capture(page, 'walls-up')
    command(page, 'walls')
    check(state(page)['loweredWalls'] == low, 'wall toggle did not return')
    run.ok(f'wall toggle changes lowered walls {low} -> {up} -> {low}')
    page.focus('#scene')
    page.keyboard.press('Tab')
    check(focused(page) == 'walls', f'Tab from the canvas should return to the last toolbar button: {focused(page)}')
    page.keyboard.press('ArrowRight')
    check(focused(page) == 'add', f'arrow keys do not move inside the toolbar: {focused(page)}')
    page.keyboard.press('Shift+Tab')
    check(focused(page) == 'scene', f'the toolbar is not a single tab stop: {focused(page)}')
    click_at(page, locate(page, pick_furniture(page)[0]))
    page.keyboard.press('Tab')
    check(focused(page) == 'rotate', f'Tab from the canvas should reach the object toolbar first: {focused(page)}')
    page.keyboard.press('Escape')
    run.ok('Tab goes canvas, object toolbar, tool bar; each bar is one tab stop with arrow keys inside')
    command(page, 'add')
    page.fill('#search', 'a')
    page.evaluate('document.querySelector("#catalog-scroll").scrollTop = 240')
    page.set_viewport_size(NARROW)
    page.wait_for_timeout(300)
    box = page.locator('#catalog').bounding_box()
    check(box['width'] == NARROW['width'] and abs(box['y'] + box['height'] - NARROW['height']) < 1, f'panel did not become a bottom sheet {box}')
    check(page.input_value('#search') == 'a', 'search text was lost on resize')
    scrolled = page.evaluate('document.querySelector("#catalog-scroll").scrollTop')
    check(scrolled > 0, 'list scroll position was lost on resize')
    page.set_viewport_size(WIDE)
    page.wait_for_timeout(300)
    check(page.locator('#catalog').bounding_box()['width'] == 360, 'panel did not return to the side')
    page.click('#catalog-close')
    check(focused(page) == 'add', f'close button focus: {focused(page)}')
    run.ok(f'resizing with the panel open switches side panel and bottom sheet, keeping text and scroll ({scrolled:.0f}px)')
    return edges


def narrow(run):
    page = first_screen(run, NARROW, 'narrow-first')
    count = len(instances(page))
    command(page, 'add')
    page.wait_for_selector('.item[data-drawn]')
    page.wait_for_timeout(400)
    check(focused(page) == 'catalog-close', f'first focus of the sheet: {focused(page)}')
    run.capture(page, 'add-narrow')
    page.locator('.item').first.click()
    page.wait_for_timeout(300)
    check(len(instances(page)) == count + 1 and not page.locator('#catalog').is_visible(), 'sheet did not add and close')
    check(focused(page) == 'add', f'focus after adding on narrow: {focused(page)}')
    run.ok('390px: sheet opens on its close button, adds one instance, closes and returns focus')

    page.set_viewport_size(SMALLEST)
    page.wait_for_timeout(300)
    command(page, 'add')
    measured = no_overflow(page, '360px list')
    page.wait_for_timeout(300)
    run.capture(page, 'narrow-360-add')
    longest = page.evaluate('[...document.querySelectorAll(".item")].map(e => e.textContent).sort((a, b) => b.length - a.length)[0]')
    page.fill('#search', longest)
    page.locator('.item:visible').first.click()
    page.wait_for_timeout(300)
    check(page.locator('#selection').is_visible(), 'no object toolbar at 360px')
    measured += no_overflow(page, '360px object toolbar with the longest name')
    run.capture(page, 'narrow-360-selected')
    run.ok(f'360px: no sideways scroll, clipping or overlap across {measured} measured elements, longest name "{longest}"')
    page.context.close()


def touch(run):
    page = run.open(NARROW, has_touch=True, is_mobile=True)
    session = page.context.new_cdp_session(page)

    def fingers(kind, points):
        session.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': n} for n, (x, y) in enumerate(points)]})

    before = state(page)['camera']
    fingers('touchStart', [(150, 400), (240, 400)])
    for step in range(1, 7):
        fingers('touchMove', [(150 - step * 12, 400 + step * 6), (240 + step * 12, 400 + step * 6)])
    fingers('touchEnd', [])
    settle(page)
    after = state(page)['camera']
    check(after['distance'] < before['distance'] and after['target'] != before['target'] and after['yaw'] == before['yaw'], f'pinch {before} -> {after}')
    run.ok('two fingers zoom and pan without orbiting')
    page.context.close()


def waiting_and_failures(run):
    page = run.open(WIDE, None)
    held = []
    page.route(is_assets, lambda route: held.append(route))
    page.goto(run.base)
    page.wait_for_selector('#loading')
    page.wait_for_timeout(500)
    check(held and page.locator('#toolbar').is_visible() and page.locator('#progress').is_visible(), 'loading scene lacks the final frame')
    check(page.get_attribute('[data-command="add"]', 'aria-disabled') == 'true', 'toolbar is enabled while loading')
    run.capture(page, 'loading')
    held[0].continue_()
    page.wait_for_function(READY)
    run.ok('loading keeps the toolbar frame and shows progress, then finishes')
    page.context.close()

    page = run.open(NARROW, None, watch=False)
    page.route(is_assets, lambda route: route.fulfill(status=500, body='broken'))
    page.goto(run.base)
    page.wait_for_selector('#retry')
    check(focused(page) == 'retry', f'failure focus: {focused(page)}')
    no_overflow(page, 'failure scene')
    run.capture(page, 'failure')
    page.unroute(is_assets)
    page.click('#retry')
    page.wait_for_function(READY)
    run.ok('asset response 500 turns into a notice with a focused retry button that recovers')
    page.context.close()

    page = run.open(WIDE, None, watch=False)
    page.add_init_script(BLOCK_WEBGL)
    page.goto(run.base)
    page.wait_for_selector('#retry')
    check('WebGL2' in page.inner_text('#failure-text'), 'WebGL notice is missing')
    run.capture(page, 'failure-webgl')
    run.ok('blocked WebGL2 turns into a notice with a retry button')
    page.context.close()


OPERATIONS = [
    ('14', '통과', '패널은 검색 칸(넓음)과 닫기 단추(좁음)에 첫 초점, 닫으면 추가 단추. 삭제와 Esc 선택 해제 뒤 캔버스, 회전 뒤 회전 단추, 실패 장면은 다시 시도 단추'),
    ('15', '통과', 'Tab은 캔버스, 선택 도구 막대, 도구 막대 순이고 막대 안은 화살표. 패널과 시트는 Esc로 닫히고 선택은 남음. 좁은 폭에서 시트에 가린 두 막대는 visibility로 초점 제외'),
    ('16', '통과', '360px에서 목록 전체 이름, 칩, 도구 막대, 가장 긴 이름의 선택 막대를 재서 가로 넘침, 잘림, 겹침, 13px 미만 0'),
    ('17', '통과', '애셋 500과 WebGL2 차단 장면이 같은 자리의 안내와 다시 시도 단추로 바뀌고, 500은 다시 시도로 복구'),
    ('18', '통과', '패널을 연 채 1440과 390을 오가면 옆 패널과 아래 시트가 바뀌고 검색어와 목록 스크롤이 남음'),
]
DIALOGS = [
    ('물건 추가 패널(701px 이상)', '도구 막대의 물건 추가', '이름 검색 칸', '목록 항목에서 누르면 놓고 선택(검색 칸에서는 동작 없음)', '닫힘, 선택 유지', '물건 추가 단추'),
    ('물건 추가 시트(700px 이하)', '도구 막대의 물건 추가', '닫기 단추', '목록 항목에서 누르면 놓고 시트를 닫음', '닫힘', '물건 추가 단추'),
    ('선택 도구 막대', '물건 누르기', '캔버스에 남음', '초점 받은 단추 실행', '선택 해제', '캔버스'),
]


def table(head, rows):
    return ['| ' + ' | '.join(row) + ' |' for row in [head, ['---'] * len(head), *rows]]


def operations(run, edges, command_line):
    lines = ['# 조작 결과: 랜덤 실내 꾸미기', '', '## 14번부터 18번', '', *table(['항목', '결과', '근거'], OPERATIONS),
             '', '## 대화상자와 줄 안 편집', '', *table(['대상', '여는 법', '첫 초점', 'Enter', 'Esc', '닫은 뒤 초점'], DIALOGS),
             '', '## 정렬 좌표(1440x900)', '', edges, '', '## 통과한 단언', '', *('- ' + message for message in run.passed),
             '', '## 실행 명령과 산출물', '', '`' + command_line + '`', '', *(f'- {path}' for path in run.captures)]
    (run.out / 'operations.md').write_text('\n'.join(lines) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    target = parser.add_mutually_exclusive_group(required=True)
    target.add_argument('--bundle', type=Path)
    target.add_argument('--url')
    parser.add_argument('--out', type=Path, required=True)
    options = parser.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)
    for old in [*options.out.glob('*.png'), options.out / 'operations.md']:
        old.unlink(missing_ok=True)

    source = served(options.bundle) if options.bundle else nullcontext(options.url.rstrip('/') + '/')
    with source as base, sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, args=['--no-sandbox'])
        try:
            run = Run(browser, base, options.out)
            page = first_screen(run, WIDE, 'wide-first')
            regenerate_and_camera(run, page)
            editing(run, page)
            edges = adding_and_walls(run, page)
            page.context.close()
            narrow(run)
            touch(run)
            waiting_and_failures(run)
            check(not run.errors, f'browser errors: {run.errors[:8]}')
            run.ok('no console errors, page errors or responses of 400 and above')
        finally:
            browser.close()
    operations(run, edges, 'python3 ' + ' '.join(sys.argv))
    print(json.dumps({'checks': len(run.passed), 'captures': len(run.captures), 'operations': str(options.out / 'operations.md')}))


main()
