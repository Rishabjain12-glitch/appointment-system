#!/usr/bin/env python3
"""Builds demo/index.html: ONE self-contained page = styles + bundled script.

Run from the project folder:
    npm run build:demo
"""
import pathlib
import re

here = pathlib.Path(__file__).parent
bundle = (here / "bundle.js").read_text()
assert "</script" not in bundle, "bundle must not contain a closing script tag"

# ---- styles: reuse the real app's CSS, adding a dark theme for the demo page ----
css = (here.parent / "Public/css/style.css").read_text()
root_new = """    --blue: light-dark(#1a73e8, #8ab4f8);
    --blue-hover: light-dark(#1765cc, #aecbfa);
    --on-blue: light-dark(#fff, #202124);
    --text: light-dark(#202124, #e8eaed);
    --muted: light-dark(#5f6368, #9aa0a6);
    --line: light-dark(#dadce0, #3c4043);
    --line2: light-dark(#f1f3f4, #2d2e31);
    --surface: light-dark(#f8f9fa, #28292c);
    --bg: light-dark(#fff, #202124);
    --error: light-dark(#d93025, #f28b82);

    --waiting-bg: light-dark(#fef7e0, #3d3220);  --waiting-fg: light-dark(#b06000, #fdd663);
    --called-bg: light-dark(#e8f0fe, #1f2f4a);   --called-fg: light-dark(#1967d2, #8ab4f8);
    --done-bg: light-dark(#e6f4ea, #1e3524);     --done-fg: light-dark(#137333, #81c995);

    color-scheme: light dark;"""
css = re.sub(r":root \{.*?--done-bg: #e6f4ea;     --done-fg: #137333;", ":root {\n" + root_new, css, flags=re.S)
for old, new in [
    ("color: var(--text);\n    background: #fff;", "color: var(--text);\n    background: var(--bg);"),
    ("background: #fff; color: var(--blue);", "background: var(--bg); color: var(--blue);"),
    ("background: var(--blue); color: #fff;", "background: var(--blue); color: var(--on-blue);"),
    (".btn:hover:not(:disabled), button.primary:hover:not(:disabled) { background: #f6fafe; }",
     ".btn:hover:not(:disabled) { background: var(--surface); }"),
    (".btn:disabled { color: #bdc1c6; background: #fff; border-color: #f1f3f4; cursor: default; }",
     ".btn:disabled { color: var(--muted); opacity: .45; background: var(--bg); border-color: var(--line2); cursor: default; }"),
    (".btn-primary:disabled { background: #f1f3f4; border-color: #f1f3f4; }",
     ".btn-primary:disabled { background: var(--line2); border-color: var(--line2); color: var(--muted); }"),
    ("border-bottom: 1px solid #f1f3f4;", "border-bottom: 1px solid var(--line2);"),
    (".field input {", ".field input {\n    background: var(--bg); color: var(--text);"),
]:
    css = css.replace(old, new)
css += """
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{min-width:0}
body{overflow-x:clip}
[hidden]{display:none!important}
.btn,button.primary{min-height:36px}
.btn:focus-visible,button.primary:focus-visible,a:focus-visible,.field input:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.demo-note{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:center;padding:10px 16px;background:var(--surface);color:var(--muted);font-size:13px;border-bottom:1px solid var(--line);text-align:center}
.demo-note .btn{padding:4px 14px;font-size:13px;min-height:30px}
.topbar{flex-wrap:wrap;gap:8px 24px;padding:14px 24px}
.topbar nav{flex-wrap:wrap;gap:8px 20px}
@media (max-width:640px){main{padding:24px 16px 48px}.now-number{font-size:84px}.now-name{font-size:28px}.latest{flex-wrap:wrap;justify-content:center;border-radius:20px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
"""

# ---- page ----
FORM = """            <section class="card">
                <h2>Register a patient</h2>
                <form class="form-row" autocomplete="off">
                    <div class="field">
                        <label for="{p}-name">Patient name</label>
                        <input id="{p}-name" name="name" required placeholder="e.g. Asha Verma">
                    </div>
                    <div class="field">
                        <label for="{p}-mobile">Mobile number</label>
                        <input id="{p}-mobile" name="mobile" required inputmode="numeric" pattern="[0-9]{{10}}" maxlength="10" placeholder="10 digits" title="Exactly 10 digits">
                    </div>
                    <div class="actions"><button class="primary" type="submit">Register</button></div>
                </form>
                <p class="message" role="status"></p>
            </section>"""

LIVE_ROW = """            <p class="live-row">
                <span class="dot on"></span><span>Live (updates reach other tabs of this browser instantly)</span>
                <span class="sep">·</span><span class="screens-text">No display screens open in this browser</span>
                <span class="sep">·</span><span>To add a screen, open this page in another tab and choose Display</span>
            </p>"""


def doctor(view, subtitle, list_id):
    return f"""        <section id="{view}" hidden>
            <h1>Doctor</h1>
            <p class="subtitle">{subtitle}</p>
{LIVE_ROW}
{FORM.format(p=view)}
            <section class="card">
                <h2>Appointments</h2>
                <div id="{list_id}" class="list table-wrap"></div>
            </section>
        </section>"""


html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Clinic appointments</title>
    <meta name="claude:search" content="A clinic appointment queue: register patients by name and mobile number, get an automatic appointment number, and call, complete or reset each appointment. A waiting-room display shows the patient being called, with a drum-and-horn fanfare and a spoken royal-court announcement. Several display screens can be open at once. Minimal Google-style design with two doctor views, one plain table and one built with the KeshavSoft json-to-dom-table library.">
    <link rel="icon" href="data:,">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
{css}
    </style>
</head>
<body>
    <header class="topbar">
        <a class="brand" href="#plain">Clinic <span>Appointments</span></a>
        <nav>
            <a href="#plain">Doctor · Plain</a>
            <a href="#keshavsoft">Doctor · KeshavSoft UI</a>
            <a href="#display">Display</a>
        </nav>
    </header>
    <div class="demo-note">
        <span>Live demo with sample patients. Data is saved only in this browser. Open this page in two tabs (one on Display) to see live updates.</span>
        <a href="https://github.com/Rishabjain12-glitch/appointment-system">Source code on GitHub</a>
        <button id="reset-demo" class="btn" type="button">Reset demo</button>
    </div>
    <main>
{doctor("plain", "Version A — table built with plain JavaScript.", "plain-list")}
{doctor("keshavsoft", "Version B — table built with KeshavSoft json-to-dom-table.", "ks-list")}
        <section id="display" class="display" hidden>
            <div style="text-align:center;padding-top:24px">
                <div class="now-label">Now calling</div>
                <div class="now"><p class="now-empty">Loading…</p></div>
                <p id="caption" class="caption"></p>
                <div class="latest-box"></div>
                <div class="sound-row">
                    <button id="sound" class="primary" type="button">Enable announcements</button>
                    <button id="test-sound" class="btn" type="button" hidden>Test sound</button>
                </div>
                <p id="sound-hint" class="muted small">Browsers only play sound after a click, so tap the button once on this screen.</p>
                <p class="live">Live: updates arrive instantly</p>
                <p id="screen-label" class="muted small"></p>
            </div>
        </section>
    </main>
    <footer class="site-footer">For any queries, please don't contact Rishab Jain.</footer>
    <script>
{bundle}
    </script>
</body>
</html>
"""
(here / "index.html").write_text(html)
print("wrote demo/index.html", len(html), "bytes")
