"""Render JPEG stills of the project at given seconds. Usage: python3 tools/stills.py 1.5 4 8 ..."""
import base64, sys, os
from playwright.sync_api import sync_playwright

url = os.environ.get('STILLS_URL', 'http://localhost:9000/tools/stills.html')
out = os.environ.get('STILLS_OUT', 'output/stills')
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', None) or None)
    page = b.new_page(viewport={'width': 1920, 'height': 1080})
    page.on('console', lambda m: m.type in ('error', 'warning') and print('console:', m.text))
    page.on('pageerror', lambda e: print('pageerror:', e))
    page.goto(url)
    page.wait_for_function('window.ready !== undefined')
    page.evaluate('window.ready')
    dur = page.evaluate('window.duration'); fps = page.evaluate('window.fps')
    print(f'duration: {dur} frames ({dur/fps:.1f}s)')
    for s in sys.argv[1:]:
        f = min(int(float(s) * fps), dur - 1)
        data = page.evaluate(f'window.capture({f})')
        path = f'{out}/t{float(s):06.2f}.jpg'
        open(path, 'wb').write(base64.b64decode(data.split(',')[1]))
        print(path)
    b.close()
