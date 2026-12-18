"""Runs the real test suites / DB inspection and renders their output as terminal-style screenshots."""
import html, re, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).parent
ANSI = re.compile(r'\x1b\[[0-9;]*[A-Za-z]')
PASS_LINE = re.compile(r'(✔|✓)')

def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, env={**__import__('os').environ, 'FORCE_COLOR': '0', 'CI': '1'})
    return ANSI.sub('', (r.stdout + r.stderr)).rstrip()

def page_html(title, prompt, body):
    lines = []
    for ln in body.splitlines():
        e = html.escape(ln)
        if PASS_LINE.search(ln): e = f'<span class="ok">{e}</span>'
        elif re.search(r'✖|FAIL|fail [1-9]', ln): e = f'<span class="bad">{e}</span>'
        elif ln.strip().startswith(('ℹ', '==', 'Test Files', 'Tests ')): e = f'<b>{e}</b>'
        lines.append(e)
    return f'''<html><body style="margin:0;background:#0d1b14"><div style="width:1100px;background:#0d1b14;color:#d6e6dc;font:13.5px/1.45 'DejaVu Sans Mono',Menlo,monospace;padding:0 0 18px">
<div style="background:#1b2f25;padding:9px 16px;color:#9fb9aa;font-size:13px">● ● ●&nbsp;&nbsp; {html.escape(title)}</div>
<pre style="margin:0;padding:14px 18px;white-space:pre-wrap"><span style="color:#6fd6a0">$ {html.escape(prompt)}</span>
{chr(10).join(lines)}</pre></div><style>.ok{{color:#7ee0a8}}.bad{{color:#ff8a80}}</style></body></html>'''

jobs = [
    ('27-tests-api.png', 'server: npm test', 'npm test', ROOT / 'server'),
    ('28-tests-client.png', 'client: npm test', 'npx vitest run --reporter=verbose', ROOT / 'client'),
    ('29-mongodb-data.png', 'server: npm run inspect', 'npm run -s inspect', ROOT / 'server'),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, title, cmd, cwd in jobs:
        out = run(cmd, cwd)
        if name.startswith('29'):
            out = '\n'.join(out.splitlines()[:78])   # first part is enough: counts, indexes, samples
        pg = b.new_page(viewport={'width': 1100, 'height': 400})
        pg.set_content(page_html(title, cmd if 'inspect' not in cmd else 'npm run inspect', out))
        pg.screenshot(path=str(OUT / name), full_page=True)
        (OUT / (name.replace('.png', '.txt'))).write_text(out + '\n')
        print('saved', name, len(out.splitlines()), 'lines')
    b.close()
