#!/usr/bin/env python3
"""Photographs the 3D hall for the no-WebGL fallback. Writes stills/ and js/stills-data.js.
usage: python3 tools/stills.py [m/inside5 ...]   names redo only those pictures.   needs: pip install playwright pillow, and Chrome with a GPU."""
import base64, io, json, os, socket, subprocess, sys, time
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = {'d': (1120, 700, 36), 'm': (420, 910, 32)}
SHOTS = {'show': [0, .14, .25, .56, .86], 'inside': [.08, .33, .54, .75, .95, 1.17, 1.4, 1.63, 1.92, 2.45], 'out': [.12, .8, 1.7]}
BANDS = {'show3': 'show', 'show4': 'show', 'inside9': 'inside'}
ACTS = ['odile', 'salt-lick', 'swans', 'grackle', 'tuba', 'moth', 'late-slip', 'nadia', 'lakefront', 'dumpling']
CONCERTS = ACTS[:6]
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
sv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
ONLY = sys.argv[1:]
data = {}
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel='chrome', headless=True, args=['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'])
        for tag, (w, h, q) in SIZES.items():
            os.makedirs(f'{R}/stills/{tag}', exist_ok=True)
            d = data[tag] = {'w': w, 'h': h, 'rects': {}, 'marquee': {}, 'lamps': {}}
            def room(show, day):
                pg = b.new_page(viewport={'width': w, 'height': h}); pg.on('pageerror', lambda e: print('PE', e))
                pg.route('**/shoot', lambda r: r.fulfill(body='<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders:wght@500..900&display=swap" rel="stylesheet"><body style="margin:0"><div id="h" style="width:100vw;height:100vh"><canvas id="c" style="width:100%;height:100%"></canvas></div>', content_type='text/html'))
                pg.goto(f'http://127.0.0.1:{port}/shoot')
                pg.evaluate("(async([s,d])=>{await document.fonts.load('800 40px \"Big Shoulders\"','A').catch(()=>0);const m=await import('/js/room.js');window.r=m.createRoom(c,{show:s,day:d});r.setMarquee([]);for(let i=0;i<6;i++)r.levels[i]=.12})", [show, day])
                return pg
            def once(pg, mode, p):
                url = pg.evaluate("([m,p])=>{for(let i=0;i<3;i++)r.still(m,h,p);return r.still(m,h,p).toDataURL('image/png')}", [mode, p])
                return Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB').resize((w, h), Image.LANCZOS)
            def shoot(pg, mode, p):
                # a busy GPU drops draws: keep going until two pictures in a row agree
                old = once(pg, mode, p)
                for _ in range(8):
                    pg.wait_for_timeout(250); new = once(pg, mode, p)
                    if max(ImageStat.Stat(ImageChops.difference(old, new).resize((56, 56))).mean) < .25: return new
                    old = new
                print('unsettled', tag, mode, p); return old
            pg = room('odile', 'odile'); pg.evaluate('r.bare(true)')
            if ONLY:
                for name in ONLY:
                    t2, k = name.split('/'); mode = k.rstrip('0123456789'); i = int(k[len(mode):])
                    if t2 == tag:
                        if mode == 'rule': pg.evaluate(f'r.setRule({i},true)')
                        shoot(pg, 'inside' if mode == 'rule' else mode, 3.6 if mode == 'rule' else SHOTS[mode][i]).save(f'{R}/stills/{name}.webp', quality=q, method=6)
                pg.close(); continue
            for mode, ps in SHOTS.items():
                for i, p in enumerate(ps):
                    shoot(pg, mode, p).save(f'{R}/stills/{tag}/{mode}{i}.webp', quality=q, method=6)
                    if f'{mode}{i}' in BANDS:
                        xy = pg.evaluate('[[-4.7,1,-3],[4.7,1,-3],[-4.7,4.2,-4],[4.7,4.2,-4]].map(q=>r.project(...q))')
                        l, t = max(0, min(x for x, _ in xy)), max(0, min(y for _, y in xy)); rr, bb = min(100, max(x for x, _ in xy)), min(100, max(y for _, y in xy))
                        px = [int(l * w / 100), int(t * h / 100), int(rr * w / 100), int(bb * h / 100)]; d['rects'][f'{mode}{i}'] = px
                    if f'{mode}{i}' == 'inside9': d['lamps']['inside9'] = [[*[round(v, 2) for v in xy], 1.6 if tag == 'm' else .9, 0, round(pg.evaluate('r.project(0,1.1,-2)')[1], 2)] for xy in pg.evaluate('[0,1,2,3,4,5].map(i=>r.project(-4.2+i*1.68,5.1,-5.4))')]
                    if mode == 'out' and i < 2:
                        xy = pg.evaluate('[[-3.9,4.78,2.72],[3.9,3.32,2.72]].map(q=>r.project(...q))'); d['marquee'][f'out{i}'] = [round(v, 2) for v in (xy[0][0], xy[0][1], xy[1][0] - xy[0][0], xy[1][1] - xy[0][1])]
            for k in range(6):
                pg.evaluate(f'r.setRule({k},true)'); shoot(pg, 'inside', 3.6).save(f'{R}/stills/{tag}/rule{k}.webp', quality=q, method=6)
            pg.close()
            for act in ACTS:
                pg = room(act, act if act in CONCERTS else 'odile')
                for k, mode in BANDS.items():
                    if mode == 'inside' and act not in CONCERTS: continue
                    shoot(pg, mode, SHOTS[mode][int(k[-1])]).crop(d['rects'][k]).save(f'{R}/stills/{tag}/{k}-{act}.webp', quality=q - 2, method=6)
                pg.close()
            for k, (l, t, rr, bb) in d['rects'].items(): d['rects'][k] = [round(v, 3) for v in (l * 100 / w, t * 100 / h, (rr - l) * 100 / w, (bb - t) * 100 / h)]
        b.close()
finally: sv.kill()
if not ONLY: open(f'{R}/js/stills-data.js', 'w').write('/* written by tools/stills.py */\nwindow.STILLS = ' + json.dumps(data) + ';\n')
print('total', sum(os.path.getsize(os.path.join(p, f)) for p, _, fs in os.walk(f'{R}/stills') for f in fs) // 1024, 'KB')
