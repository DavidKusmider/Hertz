#!/usr/bin/env python3
"""Draws docs/assets/architecture.svg: python3 tools/docs/architecture.py

Only CSS animations and system fonts, so that GitHub shows it as it is.
"""
from html import escape
from pathlib import Path

PAGE, PANEL, RAISED, LINE = "#140922", "#211235", "#35204f", "#5b3f80"
INK, MUTED, LIME, LILAC, PINK = "#f3ebfc", "#b8a5cf", "#cdf24e", "#cbb0f7", "#ff7dab"
SANS = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
MONO = "ui-monospace, 'SFMono-Regular', Consolas, monospace"

wires, boxes = [], []


def wire(path, label="", at=(0, 0), colour=LILAC, seconds=3.0, delay=0.0, both=False, dashed=False):
    """A line, and a dot that travels on it."""
    dash = ' stroke-dasharray="5 6"' if dashed else ""
    wires.append(f'<path d="{path}" fill="none" stroke="{LINE}" stroke-width="3"{dash}/>')
    for back in ([False, True] if both else [False]):
        name = "back" if back else "go"
        wires.append(
            f'<circle class="dot" r="6" fill="{colour}" style="offset-path: path(\'{path}\'); '
            f'animation: {name} {seconds}s linear {delay + (seconds / 2 if back else 0):.1f}s infinite backwards"/>')
    if label:
        x, y = at
        width = len(label) * 6.9 + 18
        wires.append(f'<rect x="{x - width / 2:.0f}" y="{y - 14}" width="{width:.0f}" height="21" rx="10" fill="{PAGE}"/>'
                     f'<text x="{x}" y="{y + 1}" text-anchor="middle" class="small" fill="{colour}">{escape(label)}</text>')


def box(x, y, width, height, title, lines, accent=LILAC, tag=""):
    parts = [f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="16" fill="{PANEL}" stroke="{accent}" stroke-width="2"/>',
             f'<text x="{x + 18}" y="{y + 32}" class="title" fill="{INK}">{escape(title)}</text>']
    if tag:
        parts.append(f'<text x="{x + width - 18}" y="{y + 31}" text-anchor="end" class="code" fill="{accent}">{escape(tag)}</text>')
    parts += [f'<text x="{x + 18}" y="{y + 57 + 20 * i}" class="text" fill="{MUTED}">{escape(line)}</text>' for i, line in enumerate(lines)]
    boxes.append("".join(parts))


def key(x, y):
    boxes.append(f'<g class="key" fill="none" stroke="{LIME}" stroke-width="4" stroke-linecap="round" transform="translate({x} {y})">'
                 '<circle cx="8" cy="8" r="7"/><path d="M15 8H36M29 8V16M36 8V14"/></g>')


# Two browsers on the left, the containers on the right
wire("M300 165 C380 165 380 270 450 270", colour=LIME, seconds=2.6, both=True)
wire("M300 420 C380 420 380 310 450 310", colour=LIME, seconds=2.6, delay=0.7, both=True)
wire("M610 290 H700", colour=LILAC, seconds=1.8, both=True)
wire("M890 240 C935 240 935 150 980 150", colour=LILAC, seconds=2.4, both=True)
wire("M890 290 H980", colour=LILAC, seconds=2.4, delay=0.5, both=True)
wire("M890 340 C935 340 935 430 980 430", colour=LILAC, seconds=2.8, delay=0.9)
wire("M1090 78 V100", colour=PINK, seconds=2.0)
wire("M795 380 V540", colour=PINK, seconds=2.6, delay=0.3, dashed=True)

boxes.append(f'<rect x="425" y="24" width="771" height="482" rx="24" fill="none" stroke="{LINE}" stroke-width="2" stroke-dasharray="8 8"/>'
             f'<rect x="449" y="12" width="262" height="25" rx="12" fill="{PAGE}"/>'
             f'<text x="458" y="31" class="code" fill="{MUTED}">docker compose up: your server</text>')
box(24, 90, 276, 138, "Ada’s browser", ["writes “See you at eight”", "AES: a new key each time", "RSA: one copy per member", "ECDSA: her signature"], LIME)
box(24, 345, 276, 138, "Bob’s browser", ["his private key never leaves it", "checks the signature", "opens the envelope", "reads “See you at eight”"], LIME)
key(246, 108)
key(246, 363)
box(450, 236, 160, 108, "Caddy", ["HTTPS and its", "certificates"], tag="proxy")
box(700, 190, 190, 190, "Next.js 16", ["pages, server actions", "accounts, Argon2id", "socket.io: live", "", "sees only envelopes"], tag="app")
box(980, 100, 200, 100, "PostgreSQL 17", ["one rule per table:", "you see only your rows"], tag="db")
box(980, 240, 200, 100, "Files", ["encrypted photos,", "voice and documents"], tag="volume")
box(980, 380, 200, 100, "Emails", ["Mailpit here, or", "your SMTP server"], tag="mail")
box(990, 40, 180, 42, "migrate", [], PINK)
box(680, 540, 230, 80, "Sign-in, if you want", ["Google, GitHub, and others"], PINK)
boxes.append(f'<text x="24" y="40" class="title" fill="{INK}">Only the browsers can read</text>'
             f'<text x="24" y="63" class="text" fill="{MUTED}">Everything on the way is noise</text>')
wave = "".join(f"{'M' if i == 0 else ' T'}{'0 0 Q15 -22 30 0' if i == 0 else f'{30 + 30 * i} 0'}" for i in range(12))
boxes.append(f'<svg x="24" y="268" width="276" height="50" viewBox="0 -25 276 50"><path class="wave" d="{wave}" fill="none" stroke="{LILAC}" stroke-width="4" stroke-linecap="round"/></svg>')

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1220 644" width="1220" height="644" role="img" aria-label="Two browsers hold the private keys. Between them a Caddy proxy, the Next.js application, PostgreSQL, the files and the mail server only carry encrypted messages.">
<style>
.title {{ font: 700 18px {SANS}; }}
.text {{ font: 500 14.5px {SANS}; }}
.small {{ font: 600 12px {SANS}; }}
.code {{ font: 600 13px {MONO}; }}
@keyframes go {{ 0% {{ offset-distance: 0%; opacity: 0; }} 12% {{ offset-distance: 12%; opacity: 1; }} 88% {{ offset-distance: 88%; opacity: 1; }} 100% {{ offset-distance: 100%; opacity: 0; }} }}
@keyframes back {{ 0% {{ offset-distance: 100%; opacity: 0; }} 12% {{ offset-distance: 88%; opacity: 1; }} 88% {{ offset-distance: 12%; opacity: 1; }} 100% {{ offset-distance: 0%; opacity: 0; }} }}
.key {{ animation: glow 2.4s ease-in-out infinite; }}
@keyframes glow {{ 0%, 100% {{ opacity: 0.45; }} 50% {{ opacity: 1; }} }}
.wave {{ animation: slide 1.6s linear infinite; }}
@keyframes slide {{ from {{ transform: translateX(-60px); }} to {{ transform: translateX(0); }} }}
@media (prefers-reduced-motion: reduce) {{ .dot {{ display: none; }} .key, .wave {{ animation: none; }} }}
</style>
<rect width="1220" height="644" rx="24" fill="{PAGE}"/>
{chr(10).join(wires)}
{chr(10).join(boxes)}
</svg>
'''
target = Path(__file__).resolve().parents[2] / "docs/assets/architecture.svg"
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(svg, encoding="utf-8")
print(target)
