"""What the pictures of the documentation share: colours, boxes, wires, sequences.

Only CSS animations, system fonts and literal colours, so that GitHub shows
them as they are, in its light and in its dark theme.
"""
from html import escape
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[2] / "docs/assets"
PAGE, PANEL, RAISED, LINE = "#140922", "#211235", "#35204f", "#5b3f80"
INK, MUTED, LIME, LILAC, PINK = "#f3ebfc", "#b8a5cf", "#cdf24e", "#cbb0f7", "#ff7dab"
SANS = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
MONO = "ui-monospace, 'SFMono-Regular', Consolas, monospace"

BASE = f"""
.head {{ font: 800 22px {SANS}; }}
.title {{ font: 700 18px {SANS}; }}
.text {{ font: 500 14.5px {SANS}; }}
.small {{ font: 600 12.5px {SANS}; }}
.code {{ font: 600 13px {MONO}; }}
@keyframes go {{ 0% {{ offset-distance: 0%; opacity: 0; }} 12% {{ offset-distance: 12%; opacity: 1; }} 88% {{ offset-distance: 88%; opacity: 1; }} 100% {{ offset-distance: 100%; opacity: 0; }} }}
@keyframes back {{ 0% {{ offset-distance: 100%; opacity: 0; }} 12% {{ offset-distance: 88%; opacity: 1; }} 88% {{ offset-distance: 12%; opacity: 1; }} 100% {{ offset-distance: 0%; opacity: 0; }} }}
.key {{ animation: glow 2.4s ease-in-out infinite; }}
@keyframes glow {{ 0%, 100% {{ opacity: 0.45; }} 50% {{ opacity: 1; }} }}
.wave {{ animation: slide 1.6s linear infinite; }}
@keyframes slide {{ from {{ transform: translateX(-60px); }} to {{ transform: translateX(0); }} }}"""


class Picture:
    """Wires are drawn first, then what stands on them."""

    def __init__(self, width: int, height: int, label: str, head: str = "", sub: str = ""):
        self.size, self.label = (width, height), label
        self.wires: list[str] = []
        self.boxes: list[str] = []
        self.rules: list[str] = []
        if head:
            self.text(28, 42, head, "head")
        if sub:
            self.text(28, 66, sub, "text", MUTED)

    def text(self, x, y, words, kind="text", colour=INK, anchor="start", more=""):
        self.boxes.append(f'<text x="{x}" y="{y}" class="{kind}" fill="{colour}" text-anchor="{anchor}"{more}>{escape(words)}</text>')

    def wire(self, path, label="", at=(0, 0), colour=LILAC, seconds=3.0, delay=0.0, both=False, dashed=False):
        """A line, and a dot that travels on it."""
        dash = ' stroke-dasharray="5 6"' if dashed else ""
        self.wires.append(f'<path d="{path}" fill="none" stroke="{LINE}" stroke-width="3"{dash}/>')
        for back in ([False, True] if both else [False]):
            self.wires.append(
                f'<circle class="dot" r="6" fill="{colour}" style="offset-path: path(\'{path}\'); '
                f'animation: {"back" if back else "go"} {seconds}s linear {delay + (seconds / 2 if back else 0):.1f}s infinite backwards"/>')
        if label:
            self.chip(*at, label, colour)

    def chip(self, x, y, label, colour=LILAC):
        width = len(label) * 7 + 20
        self.wires.append(f'<rect x="{x - width / 2:.0f}" y="{y - 15}" width="{width:.0f}" height="22" rx="11" fill="{PAGE}"/>'
                          f'<text x="{x}" y="{y + 1}" text-anchor="middle" class="small" fill="{colour}">{escape(label)}</text>')

    def box(self, x, y, width, height, title, lines=(), accent=LILAC, tag="", more="", code=False):
        parts = [f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="16" fill="{PANEL}" stroke="{accent}" stroke-width="2"/>',
                 f'<text x="{x + 18}" y="{y + 32}" class="title" fill="{INK}">{escape(title)}</text>']
        if tag:
            parts.append(f'<text x="{x + width - 18}" y="{y + 31}" text-anchor="end" class="code" fill="{accent}">{escape(tag)}</text>')
        parts += [f'<text x="{x + 18}" y="{y + 57 + 20 * i}" class="{"code" if code else "text"}" fill="{MUTED}">{escape(line)}</text>' for i, line in enumerate(lines)]
        self.boxes.append(f"<g{more}>{''.join(parts)}</g>")

    def key(self, x, y, colour=LIME):
        self.boxes.append(f'<g transform="translate({x} {y})"><g class="key" fill="none" stroke="{colour}" stroke-width="4" stroke-linecap="round">'
                          '<circle cx="8" cy="8" r="7"/><path d="M15 8H36M29 8V16M36 8V14"/></g></g>')

    def frame(self, x, y, width, height, label, colour=LINE):
        shift = len(label) * 8 + 20
        self.wires.append(f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="20" fill="none" stroke="{colour}" stroke-width="2" stroke-dasharray="8 8"/>'
                          f'<rect x="{x + 22}" y="{y - 12}" width="{shift}" height="24" rx="12" fill="{PAGE}"/>'
                          f'<text x="{x + 32}" y="{y + 5}" class="code" fill="{MUTED}">{escape(label)}</text>')

    def turn(self, start: float, end: float, total: float, rest=0.55) -> str:
        """Bright from start to end (seconds) of a loop of total seconds. The opacity is in every keyframe."""
        name = f"turn{len(self.rules)}"
        a, b, step = 100 * start / total, 100 * end / total, 1.5
        self.rules.append(f"@keyframes {name} {{ 0%, {max(a - step, 0):.1f}% {{ opacity: {rest}; }} {max(a, 0.1):.1f}%, {min(b, 98):.1f}% {{ opacity: 1; }} "
                          f"{min(b + step, 99.9):.1f}%, 100% {{ opacity: {rest}; }} }}")
        return f' class="part" style="animation: {name} {total}s linear infinite backwards"'

    def save(self, name: str):
        width, height = self.size
        rules = "\n".join(self.rules)
        body = "\n".join(self.wires + self.boxes)
        target = ASSETS / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{escape(self.label)}">
<style>{BASE}
{rules}
@media (prefers-reduced-motion: reduce) {{ .dot {{ display: none; }} .key, .wave, .part {{ animation: none !important; opacity: 1; }} }}
</style>
<rect width="{width}" height="{height}" rx="24" fill="{PAGE}"/>
{body}
</svg>
''', encoding="utf-8")
        print(target.relative_to(ASSETS.parent))


def sequence(name: str, label: str, head: str, actors: list, rows: list, width=1100):
    """actors: (title, line below, colour). rows: ("a", from, to, words), ("n", actor, words) or ("f", words): a frame title."""
    top, gap = 168, 50
    height = top + sum(64 if row[0] == "f" else gap for row in rows) + 28
    picture = Picture(width, height, label, head)
    span = (width - 220) / (len(actors) - 1)
    place = [110 + span * i for i in range(len(actors))]
    for x, (title, line, colour) in zip(place, actors):
        picture.wires.append(f'<path d="M{x:.0f} 130V{height - 20}" stroke="{LINE}" stroke-width="2" stroke-dasharray="4 6"/>')
        picture.boxes.append(f'<rect x="{x - 96:.0f}" y="66" width="192" height="64" rx="16" fill="{PANEL}" stroke="{colour}" stroke-width="2"/>')
        picture.text(f"{x:.0f}", 93, title, "title", anchor="middle")
        picture.text(f"{x:.0f}", 115, line, "small", MUTED, "middle")
    beat, y, at = 1.3, top, 0
    total = beat * sum(row[0] != "f" for row in rows) + 2
    for row in rows:
        if row[0] == "f":
            picture.boxes.append(f'<path d="M20 {y + 12}H{width - 20}" stroke="{RAISED}" stroke-width="2"/>')
            size = len(row[1]) * 8 + 24
            picture.boxes.append(f'<rect x="28" y="{y}" width="{size}" height="24" rx="12" fill="{RAISED}"/>')
            picture.text(40, y + 17, row[1], "code", INK)
            y += 64
            continue
        turn = picture.turn(at * beat, (at + 1) * beat, total)
        if row[0] == "n":
            x, words = place[row[1]], row[2]
            size = len(words) * 6.9 + 28
            left = min(max(x - size / 2, 14), width - 14 - size)
            picture.boxes.append(f'<rect x="{left:.0f}" y="{y - 21}" width="{size:.0f}" height="30" rx="8" fill="{PAGE}"/>')
            picture.boxes.append(f'<g{turn}><rect x="{left:.0f}" y="{y - 21}" width="{size:.0f}" height="30" rx="8" fill="{RAISED}"/>'
                                 f'<text x="{left + size / 2:.0f}" y="{y - 1}" text-anchor="middle" class="small" fill="{INK}">{escape(words)}</text></g>')
        else:
            x1, x2, words = place[row[1]], place[row[2]], row[3]
            way = 1 if x2 > x1 else -1
            size, middle = len(words) * 6.9 + 16, (x1 + x2) / 2
            colour = PINK if len(row) > 4 else LIME
            picture.boxes.append(f'<rect x="{middle - size / 2:.0f}" y="{y - 25}" width="{size:.0f}" height="19" rx="9" fill="{PAGE}"/>')
            picture.boxes.append(
                f'<g{turn}><path d="M{x1:.0f} {y}H{x2 - 8 * way:.0f}" stroke="{colour}" stroke-width="2.5"/>'
                f'<path d="M{x2 - 11 * way:.0f} {y - 6}L{x2 - 2 * way:.0f} {y}L{x2 - 11 * way:.0f} {y + 6}" fill="none" stroke="{colour}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
                f'<text x="{middle:.0f}" y="{y - 11}" text-anchor="middle" class="small" fill="{INK}">{escape(words)}</text></g>')
        y += gap
        at += 1
    picture.save(name)
