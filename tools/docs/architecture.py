"""Draws docs/assets/architecture.svg: python3 tools/docs/architecture.py

Only CSS animations and system fonts, so that GitHub shows it as it is.
"""
from draw import INK, LILAC, LIME, LINE, MUTED, PAGE, PINK, Picture

picture = Picture(1220, 644, "Two browsers hold the private keys. Between them a Caddy proxy, the Next.js application, and the project of Supabase only carry encrypted messages.")
wire, box, key, boxes = picture.wire, picture.box, picture.key, picture.boxes

# Two browsers on the left, the containers on the right
wire("M300 165 C380 165 380 270 450 270", colour=LIME, seconds=2.6, both=True)
wire("M300 420 C380 420 380 310 450 310", colour=LIME, seconds=2.6, delay=0.7, both=True)
wire("M610 290 H700", colour=LILAC, seconds=1.8, both=True)
wire("M890 240 C935 240 935 150 980 150", colour=LILAC, seconds=2.4, both=True)
wire("M890 290 H980", colour=LILAC, seconds=2.4, delay=0.5, both=True)
wire("M890 340 C935 340 935 430 980 430", colour=LILAC, seconds=2.8, delay=0.9)
wire("M795 440 V380", colour=PINK, seconds=2.0)
wire("M1090 480 V540", colour=PINK, seconds=2.6, delay=0.3, dashed=True)

boxes.append(f'<rect x="425" y="110" width="490" height="400" rx="24" fill="none" stroke="{LINE}" stroke-width="2" stroke-dasharray="8 8"/>'
             f'<rect x="449" y="98" width="262" height="25" rx="12" fill="{PAGE}"/>'
             f'<text x="458" y="117" class="code" fill="{MUTED}">docker compose up: your server</text>'
             f'<rect x="955" y="40" width="250" height="470" rx="24" fill="none" stroke="{LIME}" stroke-width="2" stroke-dasharray="8 8"/>'
             f'<rect x="975" y="28" width="86" height="25" rx="12" fill="{PAGE}"/><text x="984" y="47" class="code" fill="{MUTED}">Supabase</text>')
box(24, 90, 276, 138, "Ada’s browser", ["writes “See you at eight”", "AES: a new key each time", "RSA: one copy per member", "ECDSA: her signature"], LIME)
box(24, 345, 276, 138, "Bob’s browser", ["his private key never leaves it", "checks the signature", "opens the envelope", "reads “See you at eight”"], LIME)
key(246, 108)
key(246, 363)
box(450, 236, 160, 108, "Caddy", ["HTTPS and its", "certificates"], tag="proxy")
box(700, 190, 190, 190, "Next.js 16", ["pages, server actions", "who may ask for what", "socket.io: live", "", "sees only envelopes"], tag="app")
box(980, 100, 200, 100, "PostgreSQL", ["one rule per table:", "you see only your rows"])
box(980, 240, 200, 100, "Storage", ["encrypted photos,", "voice and documents"])
box(980, 380, 200, 100, "Auth", ["accounts, sessions,", "emails"])
box(700, 440, 190, 46, "migrate", [], PINK)
box(905, 540, 300, 80, "Outside", ["your SMTP server; Google, GitHub…"], PINK)
boxes.append(f'<text x="24" y="40" class="title" fill="{INK}">Only the browsers can read</text>'
             f'<text x="24" y="63" class="text" fill="{MUTED}">Everything on the way is noise</text>')
wave = "".join(f"{'M' if i == 0 else ' T'}{'0 0 Q15 -22 30 0' if i == 0 else f'{30 + 30 * i} 0'}" for i in range(12))
boxes.append(f'<svg x="24" y="268" width="276" height="50" viewBox="0 -25 276 50"><path class="wave" d="{wave}" fill="none" stroke="{LILAC}" stroke-width="4" stroke-linecap="round"/></svg>')

picture.save("architecture.svg")
