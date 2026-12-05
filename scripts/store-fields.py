#!/usr/bin/env python3
"""Builds dist/store-fields.html: every Chrome Web Store field with a copy button, from store/listing.md."""
import html, json
from pathlib import Path

R = Path(__file__).resolve().parent.parent
s = (R / 'store' / 'listing.md').read_text()
version = json.loads((R / 'extension' / 'manifest.json').read_text())['version']

def block(after):
    i = s.index(after); a = s.index('```', i) + 3; a = s.index('\n', a) + 1
    return s[a:s.index('```', a)].strip()

shots = sorted(p.name for p in (R / 'store').glob('screenshot-*.png'))
sections = [
    ("Package", [("Package ZIP", f"{R}/dist/github-tab-sweeper-{version}.zip", "path")]),
    ("Store listing", [
        ("Description", block("### Description – English"), "text"),
        ("Category", "Developer Tools", "text"),
        ("Language", "English", "text"),
        ("Store icon 128×128", f"{R}/extension/icons/icon-128.png", "path"),
        *[(f"Screenshot {i}", f"{R}/store/{n}", "path") for i, n in enumerate(shots, 1)],
        ("Small promo tile 440×280", f"{R}/store/promo-small-440x280.png", "path"),
        ("Marquee promo tile 1400×560", f"{R}/store/promo-marquee-1400x560.png", "path"),
        ("Homepage URL", "https://github.com/toolwerk/github-tab-sweeper", "text"),
        ("Support URL", "https://github.com/toolwerk/github-tab-sweeper/issues", "text"),
    ]),
    ("Privacy practices", [
        ("Single purpose description", block("### Single purpose"), "text"),
        ("Justification: tabs", block("**tabs**"), "text"),
        ("Justification: scripting", block("**scripting**"), "text"),
        ("Justification: host permission", block("**Host permission"), "text"),
        ("Remote code", "No, I am not using remote code", "note"),
        ("Data usage", "Tick none of the data types. Tick all three certifications.", "note"),
        ("Privacy policy URL", "https://github.com/toolwerk/github-tab-sweeper/blob/main/PRIVACY.md", "text"),
    ]),
    ("Distribution", [("Visibility", "Unlisted", "note"), ("Regions", "All regions", "note")]),
]
out = ['''<!DOCTYPE html><html><head><meta charset="utf-8"><title>Store fields – Tab Sweeper for GitHub</title><style>
:root{color-scheme:light dark;--bg:#fff;--fg:#1f2328;--mut:#656d76;--line:#e3e5e8;--box:#f6f8fa}
@media(prefers-color-scheme:dark){:root{--bg:#17161c;--fg:#e6e6ea;--mut:#8b8b95;--line:#2e2d36;--box:#1f1e26}}
body{font:15px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--fg);max-width:860px;margin:32px auto;padding:0 20px}
h1{font-size:24px;margin:0 0 4px}.lead{color:var(--mut);margin:0 0 28px}
h2{font-size:18px;margin:34px 0 10px;padding-bottom:6px;border-bottom:1px solid var(--line)}
.f{margin:14px 0}.f .l{display:flex;justify-content:space-between;align-items:center;font-weight:600;margin-bottom:4px}
pre{white-space:pre-wrap;background:var(--box);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:0;font:13.5px/1.5 ui-monospace,monospace}
.note{color:var(--mut)}button{font:inherit;font-size:13px;border:0;border-radius:6px;padding:4px 12px;background:#8250df;color:#fff;cursor:pointer}button.ok{background:#1a7f37}
</style></head><body><h1>Store fields – Tab Sweeper for GitHub</h1>
<p class="lead">Click “Copy” and paste into the dashboard. For files: copy the path, click the upload button in the dashboard, press Ctrl+L in the file dialog and paste.</p>''']
for title, fields in sections:
    out.append(f'<h2>{title}</h2>')
    for label, val, kind in fields:
        if kind == 'note':
            out.append(f'<div class="f"><div class="l">{html.escape(label)}</div><div class="note">{html.escape(val)}</div></div>')
        else:
            btn = 'Copy path' if kind == 'path' else 'Copy'
            out.append(f'<div class="f"><div class="l">{html.escape(label)}<button>{btn}</button></div><pre>{html.escape(val)}</pre></div>')
out.append('''<script>document.querySelectorAll('button').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(b.closest('.f').querySelector('pre').textContent);const t=b.textContent;b.textContent='Copied';b.classList.add('ok');setTimeout(()=>{b.textContent=t;b.classList.remove('ok')},1500)})</script></body></html>''')
(R / 'dist').mkdir(exist_ok=True)
(R / 'dist' / 'store-fields.html').write_text('\n'.join(out))
print(R / 'dist' / 'store-fields.html')
