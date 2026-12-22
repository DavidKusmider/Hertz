"""Draws the banners of docs/: python3 tools/docs/banners.py

Each page is a station on the same radio dial. Its needle finds the station,
and the noise becomes a clean wave.
"""
from html import escape
from math import sin
from random import Random

from draw import ASSETS, INK, LILAC, LIME, LINE, MONO, MUTED, PAGE, PANEL, PINK, SANS

# name, title, line below, and the drawing (100 x 100, each path draws itself)
PAGES = [
    ("01-overview", "Overview", "What Hertz is, who uses it, and the numbers", ["M50 6A44 44 0 1 1 49.9 6", "M68 32L56 56L32 68L44 44Z"]),
    ("02-features", "Features", "Everything you can do, with pictures", ["M8 14H92V72H46L24 92V72H8Z", "M24 44Q31 26 38 44T52 44T66 44T80 44"]),
    ("03-architecture", "Architecture", "Two containers, Supabase, and the path of one request", ["M6 10H42V40H6Z", "M58 10H94V40H58Z", "M32 62H68V92H32Z", "M24 40V52H76V40M50 52V62"]),
    ("04-tech-stack", "Tech stack", "Each tool, its version, and why it is there", ["M50 8L92 30L50 52L8 30Z", "M8 50L50 72L92 50", "M8 70L50 92L92 70"]),
    ("05-data-model", "Data model", "The tables, and what is readable in them", ["M12 22A38 14 0 1 1 88 22A38 14 0 1 1 12 22", "M12 22V78A38 14 0 0 0 88 78V22", "M12 50A38 14 0 0 0 88 50"]),
    ("06-security", "Security", "Accounts, sessions, limits, headers and rules", ["M50 6L88 20V48C88 72 70 88 50 94C30 88 12 72 12 48V20Z", "M32 50L45 63L69 36"]),
    ("07-encryption", "Encryption", "The life of one message, from device to device", ["M30 34A20 20 0 1 1 29.9 34", "M44 68L92 20M78 34L90 46M66 46L76 56"]),
    ("08-administration", "Administration", "Groups and co-admins, and the care of a server", ["M10 28L30 50L50 16L70 50L90 28L82 82H18Z", "M18 68H82"]),
    ("09-languages", "Languages", "English and French, and how to add a text", ["M6 10H60V50H34L20 64V50H6Z", "M70 36H94V78H82V92L66 78H42V62", "M24 40L33 20L42 40M27 34H39"]),
    ("10-emails", "Emails", "Two emails, one use each, sent by Supabase", ["M8 20H92V80H8Z", "M8 22L50 56L92 22"]),
    ("11-deployment", "Deployment", "One command on your computer, or on a server", ["M50 58V8M32 26L50 8L68 26", "M14 46V90H86V46"]),
    ("12-configuration", "Configuration", "Each variable of the .env file", ["M22 8V92M50 8V92M78 8V92", "M12 34H32M40 64H60M68 26H88"]),
    ("13-testing", "Testing", "Several people in a real browser", ["M36 8H64M42 8V36L14 84Q12 92 22 92H78Q88 92 86 84L58 36V8", "M28 62H72"]),
    ("14-troubleshooting", "Troubleshooting", "Known messages, and what to do", ["M4 50H26L36 18L50 84L62 34L70 50H96"]),
]
# The guide of docs/supabase
GUIDE = [
    ("README", "Hertz with Supabase", "Two versions, and which one to choose", ["M56 6L14 58H50V94L86 42H50Z"]),
    ("01-how-it-works", "How it works", "Tokens, rows and files, and a server in between", ["M8 34H36V66H8Z", "M64 34H92V66H64Z", "M36 44H64M64 56H36"]),
    ("02-supabase-side", "The Supabase side", "Create the project, and each setting to change", ["M22 8V92M50 8V92M78 8V92", "M12 34H32M40 64H60M68 26H88"]),
    ("03-project-side", "The project side", "Five values, one certificate, one command", ["M8 14H92V86H8Z", "M22 36L36 50L22 64M46 66H70"]),
    ("04-local-supabase", "On your computer", "Everything, without an account", ["M14 16H86V66H14Z", "M4 82H96", "M52 24L38 44H50V58L64 38H52Z"]),
]
# The pages of docs/tech, on a dial of their own
TOOLS = [
    ("docker", "Docker", "Namespaces, capabilities, layers and digests", ["M6 56H94Q90 88 52 88Q14 88 6 56Z", "M18 40H34V56H18ZM36 40H52V56H36ZM54 40H70V56H54ZM36 22H52V38H36Z"]),
    ("caddy", "Caddy", "ACME, TLS 1.3 and a trusted hop", ["M50 6L88 20V48C88 72 70 88 50 94C30 88 12 72 12 48V20Z", "M36 48H64V70H36ZM41 48V40A9 9 0 0 1 59 40V48"]),
    ("nodejs", "Node.js", "One event loop, one pool, one trust domain", ["M50 6L90 28V72L50 94L10 72V28Z", "M34 64V38L66 64V38"]),
    ("typescript", "TypeScript", "Proofs at build time, checks at run time", ["M8 8H92V92H8Z", "M22 48H50M36 48V80", "M80 52Q60 42 60 56T80 72Q78 86 58 78"]),
    ("nextjs", "Next.js", "RSC payloads, action endpoints, a nonce per page", ["M50 6A44 44 0 1 1 49.9 6", "M36 68V32L70 78M66 32V56"]),
    ("socket-io", "socket.io", "Engine.IO packets, origin check, rooms", ["M50 42A8 8 0 1 1 49.9 42", "M30 30A28 28 0 0 0 30 70M70 30A28 28 0 0 1 70 70", "M16 16A48 48 0 0 0 16 84M84 16A48 48 0 0 1 84 84"]),
    ("postgresql", "PostgreSQL", "Roles, row level security, security definer", ["M12 22A38 14 0 1 1 88 22A38 14 0 1 1 12 22", "M12 22V78A38 14 0 0 0 88 78V22", "M34 56L46 68L68 44"]),
    ("pg", "pg", "Bound parameters, and an identity per transaction", ["M8 20H40V80H8Z", "M60 20H92V80H60Z", "M40 34H60M40 50H60M40 66H60"]),
    ("supabase", "Supabase", "JWT, Auth, Storage, and one key above every rule", ["M56 6L14 58H50V94L86 42H50Z"]),
    ("web-crypto", "Web Crypto", "AES-GCM, RSA-OAEP, ECDSA, and their limits", ["M20 44H80V92H20Z", "M32 44V28A18 18 0 0 1 68 28V44", "M50 60V76"]),
    ("crypto-libraries", "Crypto libraries", "BIP-39, Argon2id, HMAC and TOTP", ["M12 12H88V88H12Z", "M26 32H46M56 32H74M26 50H40M50 50H74M26 68H52M62 68H74"]),
    ("indexeddb", "IndexedDB", "Private keys by origin, and at rest", ["M8 12H92V88H8Z", "M8 30H92", "M30 48A20 8 0 1 1 70 48A20 8 0 1 1 30 48V70A20 8 0 0 0 70 70V48"]),
    ("react", "React", "Reconciliation, encoding, races", ["M6 50A44 17 0 1 1 6 50.1", "M28 12A44 17 60 1 0 72 88A44 17 60 1 0 28 12", "M72 12A44 17 -60 1 1 28 88A44 17 -60 1 1 72 12"]),
    ("tailwind-css", "Tailwind CSS", "A static compiler, and custom properties", ["M8 44Q20 20 40 28T68 34T92 16", "M8 78Q20 54 40 62T68 68T92 50"]),
    ("headless-ui", "Headless UI", "The contract of a modal dialog", ["M8 12H92V88H8Z", "M8 32H92M72 22H80", "M30 50H70M30 66H54"]),
    ("small-libraries", "Small libraries", "Four dependencies, and how to review one", ["M10 10H42V42H10Z", "M58 10H90V42H58Z", "M10 58H42V90H10Z", "M74 56V92M56 74H92"]),
    ("web-audio", "Audio and canvas", "Capture, hostile media, and what the size tells", ["M36 12Q50 0 64 12V46Q50 60 36 46Z", "M22 40Q22 72 50 72T78 40", "M50 72V92M32 92H68"]),
    ("eslint", "ESLint", "Static analysis, and what it cannot see", ["M28 8H72L94 50L72 92H28L6 50Z", "M34 52L46 64L68 38"]),
    ("playwright", "Playwright", "Security properties, tested end to end", ["M8 14H92V86H8Z", "M8 32H92", "M46 46L74 58L62 63L57 76Z"]),
]
STYLE = f"""
.title {{ font: 800 50px {SANS}; }}
.big {{ font: 800 72px {SANS}; }}
.sub {{ font: 500 20px {SANS}; }}
.code {{ font: 600 14px {MONO}; }}
.icon path {{ stroke-dasharray: 100; animation: draw 7s ease-in-out infinite; }}
@keyframes draw {{ 0% {{ stroke-dashoffset: 100; opacity: 0; }} 3% {{ opacity: 1; }} 28%, 88% {{ stroke-dashoffset: 0; opacity: 1; }} 100% {{ stroke-dashoffset: 0; opacity: 0; }} }}
.clean {{ animation: clean 7s linear infinite; }}
@keyframes clean {{ 0%, 12% {{ opacity: 0; }} 30%, 90% {{ opacity: 1; }} 100% {{ opacity: 0; }} }}
.noise {{ animation: noise 7s linear infinite; }}
@keyframes noise {{ 0%, 12% {{ opacity: 0.9; }} 30%, 90% {{ opacity: 0.12; }} 100% {{ opacity: 0.9; }} }}
.slide {{ animation: slide 2.4s linear infinite; }}
@keyframes slide {{ from {{ transform: translateX(-80px); }} to {{ transform: translateX(0); }} }}"""


def noise(width: int, y: float, high: float, seed: int) -> str:
    random = Random(seed)
    return "M" + "L".join(f"{x} {y + high * sin(x * 0.9) * random.uniform(-1, 1):.1f}" for x in range(0, width + 1, 9))


def banner(name: str, label: str, width: int, height: int, station: float, body: str, drawing: list[str], start: float):
    dial = height - 30
    left, right = 64, width - 64
    needle = left + (right - left) * station
    marks = "".join(f'<path d="M{left + (right - left) * i / 104:.1f} {dial}v{-14 if i % 8 == 0 else -7}" stroke="{LINE}" stroke-width="2"/>' for i in range(105))
    wave = f"M-80 {height / 2}" + "q20 -46 40 0t40 0" + "t40 0" * (2 * (width // 80 + 1))
    icon = "".join(f'<path pathLength="100" d="{path}" style="animation-delay: {0.35 * i:.2f}s"/>' for i, path in enumerate(drawing))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{escape(label)}">
<defs><clipPath id="card"><rect width="{width}" height="{height}" rx="24"/></clipPath>
<linearGradient id="fade"><stop offset="0.5" stop-color="{PAGE}"/><stop offset="0.74" stop-color="{PAGE}" stop-opacity="0"/></linearGradient></defs>
<style>{STYLE}
.needle {{ animation: find 7s cubic-bezier(0.3, 0.1, 0.2, 1) infinite; }}
@keyframes find {{ 0% {{ transform: translateX({start - needle:.0f}px); }} 14% {{ transform: translateX(26px); }} 20% {{ transform: translateX(-10px); }} 26%, 92% {{ transform: translateX(0); }} 100% {{ transform: translateX({start - needle:.0f}px); }} }}
@media (prefers-reduced-motion: reduce) {{ .needle, .icon path, .clean, .noise, .slide {{ animation: none !important; }} .icon path {{ stroke-dasharray: none; }} .noise {{ opacity: 0; }} }}
</style>
<g clip-path="url(#card)">
<rect width="{width}" height="{height}" fill="{PAGE}"/>
<path class="noise" d="{noise(width, height / 2, 44, len(name))}" fill="none" stroke="{LILAC}" stroke-width="2.5" stroke-linejoin="round"/>
<g class="clean"><path class="slide" d="{wave}" fill="none" stroke="{LILAC}" stroke-width="5" stroke-opacity="0.55"/></g>
<rect width="{width}" height="{height}" fill="url(#fade)"/>
<rect y="{dial - 22}" width="{width}" height="60" fill="{PAGE}"/>
{marks}
<g class="needle"><path d="M{needle:.1f} {dial + 8}V{dial - 22}" stroke="{PINK}" stroke-width="5" stroke-linecap="round"/><circle cx="{needle:.1f}" cy="{dial - 24}" r="7" fill="{PINK}"/></g>
{body}
<circle cx="{width - 180}" cy="{height / 2 - 24}" r="78" fill="{PANEL}" stroke="{LINE}" stroke-width="2"/>
<g class="icon" transform="translate({width - 222} {height / 2 - 66}) scale(0.84)" fill="none" stroke="{LIME}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">{icon}</g>
</g>
</svg>
'''
    target = ASSETS / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(svg, encoding="utf-8")
    print(target.relative_to(ASSETS.parent))


for pages, folder, series in ((PAGES, "banners", "Hertz documentation"), (GUIDE, "banners/supabase", "Hertz with Supabase"), (TOOLS, "banners/tech", "Hertz tech stack")):
    for number, (name, title, line, drawing) in enumerate(pages, 1):
        station = (number - 0.5) / len(pages)
        banner(f"{folder}/{name}.svg", f"{title}: {line}", 1200, 240, station,
               f'<text x="64" y="58" class="code" fill="{LILAC}">{series}, {number} of {len(pages)}</text>'
               f'<text x="61" y="116" class="title" fill="{INK}">{escape(title)}</text><text x="64" y="154" class="sub" fill="{MUTED}">{escape(line)}</text>',
               drawing, 64 if station > 0.5 else 1136)
banner("banner.svg", "Hertz documentation: a clear signal for the people you choose, noise for everybody else", 1200, 300, 0.36,
       f'<text x="60" y="112" class="big" fill="{INK}">Hertz</text><text x="64" y="156" class="sub" fill="{INK}">The documentation, on one dial</text>'
       f'<text x="64" y="188" class="sub" fill="{MUTED}">A clear signal for the people you choose. Noise for everybody else.</text>',
       ["M12 40V60", "M31 22V78", "M50 8V92", "M69 28V72", "M88 40V60"], 1136)
