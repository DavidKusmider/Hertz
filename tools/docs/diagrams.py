"""Draws the diagrams of docs/: python3 tools/docs/diagrams.py"""
from draw import (
    INK,
    LILAC,
    LIME,
    LINE,
    MUTED,
    PAGE,
    PANEL,
    PINK,
    RAISED,
    Picture,
    sequence,
)

# ---------------------------------------------------------------- one request
p = Picture(1220, 470, "A request passes Caddy, the origin check of src/proxy.ts, the action, then PostgreSQL applies its rules. The answer goes back, and socket.io tells the other browsers.",
            "One click, from the browser to the database", "Each stop can refuse. Nothing goes on without the one before.")
stops = [
    (28, 190, "Browser", ["encrypts first,", "then sends"], LIME, "①"),
    (258, 200, "Caddy", ["HTTPS, hides the", "files of the project"], LILAC, "②"),
    (498, 200, "src/proxy.ts", ["origin of the form,", "headers, CSP nonce"], LILAC, "③"),
    (738, 200, "Action", ["session, limits,", "size, format"], LILAC, "④"),
    (978, 214, "PostgreSQL", ["one transaction,", "row level security"], PINK, "⑤"),
]
for i, (x, width, title, lines, colour, number) in enumerate(stops):
    if i:
        before = stops[i - 1][0] + stops[i - 1][1]
        p.wire(f"M{before} 165H{x}", colour=LIME, seconds=2.4, delay=i * 0.35, both=True)
    p.box(x, 110, width, 110, title, lines, colour, number)
p.wire("M838 220V320", colour=LIME, seconds=2, delay=1.6)
p.wire("M738 365H498", colour=LIME, seconds=2, delay=2.0)
p.wire("M258 365H218", colour=LIME, seconds=1.6, delay=2.6)
p.wire("M498 365H458", colour=LIME, seconds=1.6, delay=2.4)
p.box(738, 320, 200, 96, "socket.io", ["after the commit only"], LIME, "⑥")
p.box(498, 320, 200, 96, "The room", ["members online"], LILAC)
p.wires.append(f'<path d="M738 365H698" stroke="{LINE}" stroke-width="3"/>')
p.box(28, 320, 430, 96, "The other browsers", ["check the signature, open the envelope, show the text"], LIME)
p.save("request-flow.svg")

# ---------------------------------------------------------------- deployment
p = Picture(1220, 520, "Docker builds the image in three stages, then Compose updates the tables in Supabase, starts the application, and opens the proxy last.",
            "docker compose up -d --build --wait", "First the image, then the containers, one after the other")
p.frame(28, 104, 1164, 136, "docker build: three stages")
for i, (x, title, lines, tag) in enumerate([(56, "deps", ["npm ci, from the lock file", "cached until it changes"], "1"), (450, "build", ["next build, then pack.mjs", "keeps only what runs"], "2"), (844, "final", ["Node.js on Alpine, no npm", "a user without rights"], "3")]):
    if i:
        p.wire(f"M{x - 74} 172H{x}", colour=LILAC, seconds=1.8, delay=i * 0.5)
    p.box(x, 126, 320, 96, title, lines, LILAC, tag)
p.wire("M1004 222 V276 H138 V310", colour=LIME, seconds=4.2)
p.frame(28, 300, 1164, 192, "docker compose: in this order", LIME)
total = 9
for i, (x, title, lines) in enumerate([(56, "migrate", ["runs the missing SQL", "files at Supabase,", "then stops"]), (342, "app", ["Next.js and socket.io,", "checked at", "/api/health"]), (628, "proxy", ["Caddy opens the ports", "80 and 443", ""]), (914, "Ready", ["https://localhost,", "or your own address"])]):
    if i:
        p.wire(f"M{x - 36} 400H{x}", colour=LIME, seconds=1.6, delay=i * 0.4)
    p.box(x, 330, 250, 136, title, lines, LIME if title == "Ready" else LILAC, "" if title == "Ready" else str(i + 1), p.turn(i * 1.5, total, total, 0.3))
p.save("deploy-pipeline.svg")

# ---------------------------------------------------------------- the envelope
p = Picture(1220, 560, "The text is closed with a new AES key. That key is closed once for each member with RSA. The author signs the result. The server only receives the envelope.",
            "How one message is closed", "Everything here happens in the browser of the author")
p.box(28, 110, 300, 96, "“See you at eight”", ["the text, answered message, file"], LIME)
p.box(28, 262, 300, 96, "A new AES-256 key", ["random, for this message only"], LIME)
p.box(28, 414, 300, 96, "Her signing key", ["ECDSA P-256, cannot be exported"], LIME)
p.key(272, 280)
p.wire("M328 158H470", colour=LIME, seconds=2.2)
p.wire("M328 300C400 300 400 176 470 176", colour=LIME, seconds=2.6, delay=0.4)
p.wire("M328 316H470", colour=LIME, seconds=2.2, delay=0.9)
p.wire("M328 462H470", colour=LIME, seconds=2.2, delay=1.4)
p.box(470, 110, 300, 96, "AES-256-GCM", ["closes the text, and its place:", "message:<group>:<author>"], LILAC)
p.box(470, 248, 300, 124, "RSA-OAEP 3072", ["closes the key, once per member:", "with the public key of Ada", "with the public key of Bob"], LILAC)
p.box(470, 414, 300, 96, "ECDSA", ["signs the place, iv and data"], LILAC)
p.wire("M600 206V248", colour=LILAC, seconds=2, delay=0.6, dashed=True)
p.wire("M770 158C830 158 830 230 890 230", colour=LILAC, seconds=2.2, delay=0.8)
p.wire("M770 310H890", colour=LILAC, seconds=2.2, delay=1.2)
p.wire("M770 462C830 462 830 382 890 382", colour=LILAC, seconds=2.2, delay=1.7)
p.boxes.append(f'<rect x="890" y="110" width="302" height="400" rx="18" fill="{PANEL}" stroke="{PINK}" stroke-width="2.5"/>'
               f'<path d="M892 126L1041 208L1190 126" fill="none" stroke="{PINK}" stroke-width="2.5"/>')
p.text(912, 246, "What the server gets", "title")
for i, line in enumerate(["v     3", "iv    12 bytes", "data  7f 1c e9 04 …", "keys  { ada: …, bob: … }", "sig   64 bytes"]):
    p.text(912, 284 + 32 * i, line, "code", LILAC, more=' xml:space="preserve"')
p.text(912, 464, "It cannot open any of it.", "text", MUTED)
p.save("diagrams/envelope.svg")

# ---------------------------------------------------------------- keys and words
p = Picture(1220, 500, "The browser makes two key pairs. The public keys go to the server. The private keys stay in IndexedDB, and an encrypted backup that only the 12 words can open is stored.",
            "Two key pairs and twelve words", "Made once, in the browser, at the end of the sign-up")
p.box(28, 120, 300, 110, "Two key pairs", ["RSA-OAEP 3072: to encrypt", "ECDSA P-256: to sign"], LIME)
p.box(28, 330, 300, 110, "12 words", ["128 random bits, BIP-39", "shown to the person only"], LIME)
p.key(272, 138)
p.wire("M328 145H930", "public keys", (620, 145), LILAC, 3)
p.wire("M328 190C420 190 420 250 470 250", colour=LIME, seconds=2.4, delay=0.4)
p.wire("M328 385H470", colour=LIME, seconds=2, delay=0.8)
p.wire("M770 385H930", "closed box", (850, 385), LILAC, 2.2, 1.2)
p.wire("M328 215C400 215 400 355 470 355", colour=LIME, seconds=2.4, delay=0.8)
p.box(470, 200, 300, 96, "IndexedDB of the browser", ["private keys, not extractable"], LIME)
p.box(470, 330, 300, 110, "HKDF, then AES-256-GCM", ["the words become a key that", "closes a copy of the private keys"], LILAC)
p.box(930, 120, 262, 320, "The server keeps", ["users.public_key", "both, for everybody", "", "user_backup.backup", "the closed box, given back", "only to its owner", "", "It never sees the words,", "so it cannot open the box."], PINK)
p.save("diagrams/identity.svg")

# ---------------------------------------------------------------- two roles
p = Picture(1220, 470, "The site signs in to PostgreSQL as hertz_app, which can only call a few functions. For each request it becomes authenticated, for one person, and the rules filter every row.",
            "Two roles, so that a mistake shows nothing", "Even a query that forgets its “where” only returns the rows of the person who asks")
p.box(28, 180, 230, 130, "The site", ["one transaction for", "each request, in the", "name of one person"], LILAC, "app")
p.wire("M258 215C310 215 310 160 360 160", colour=LILAC, seconds=2.2)
p.wire("M258 275C310 275 310 350 360 350", colour=LIME, seconds=2.2, delay=0.6)
p.box(360, 105, 330, 110, "hertz_app", ["signs in, checks sessions", "no table at all"], LILAC)
p.box(360, 295, 330, 110, "authenticated", ["sub = Bob", "session_id = his device"], LIME, code=True)
p.wire("M690 160H820", colour=LILAC, seconds=2, delay=0.4)
p.wire("M690 350H740", colour=LIME, seconds=1.4, delay=1)
p.box(820, 105, 372, 110, "hertz_internal", ["read_session(), lost_files()", "and two others"], LILAC, code=True)
p.wire("M780 350H870", colour=LIME, seconds=1.6, delay=1.4)
p.boxes.append(f'<rect x="740" y="262" width="22" height="180" rx="11" fill="{LIME}"/><rect x="768" y="262" width="12" height="180" rx="6" fill="{LIME}" opacity="0.4"/>')
p.text(792, 292, "rules", "small", LIME)
for i, (who, mine) in enumerate([("group of Bob", 1), ("group of Eve", 0), ("direct chat of Bob", 1), ("notification of Ada", 0)]):
    y = 256 + 48 * i
    p.boxes.append(f'<rect x="870" y="{y}" width="322" height="38" rx="12" fill="{PANEL}" stroke="{LIME if mine else LINE}" stroke-width="2"/>')
    p.text(888, y + 25, who, "text", INK if mine else MUTED)
    p.text(1174, y + 25, "shown" if mine else "does not exist", "small", LIME if mine else PINK, "end")
p.save("diagrams/row-level-security.svg")

# ---------------------------------------------------------------- attempts
p = Picture(1100, 360, "Eight wrong passwords are allowed in fifteen minutes for one address from one place. The ninth is refused without checking it. After the window, the counter starts again.",
            "Nine attempts to guess a password", "8 in 15 minutes, for one email address and one place")
p.wires.append(f'<path d="M60 220H1040" stroke="{LINE}" stroke-width="3"/>')
p.frame(50, 110, 770, 180, "15 minutes", LILAC)
for i in range(9):
    x, last = 100 + i * 82, i == 8
    turn = p.turn(0.8 * i + 0.4, 10.5, 11, 0.12)
    colour = PINK if last else LILAC
    p.boxes.append(f'<g{turn}><circle cx="{x}" cy="220" r="24" fill="{PANEL}" stroke="{colour}" stroke-width="3"/>'
                   f'<text x="{x}" y="226" text-anchor="middle" class="title" fill="{INK}">{i + 1}</text>'
                   f'<text x="{x}" y="174" text-anchor="middle" class="small" fill="{colour}">{"refused" if last else "wrong"}</text></g>')
p.boxes.append(f'<g{p.turn(8.6, 10.5, 11, 0.12)}><circle cx="930" cy="220" r="24" fill="{LIME}"/><path d="M919 220l8 8l15 -16" fill="none" stroke="{PAGE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
               f'<text x="930" y="174" text-anchor="middle" class="small" fill="{LIME}">counter at zero</text></g>')
p.text(60, 328, "“Too many attempts. Wait a few minutes and try again.” The right password sets the counter to zero.", "text", MUTED)
p.save("diagrams/attempts.svg")

# ---------------------------------------------------------------- one secret
p = Picture(1220, 420, "APP_SECRET becomes separate keys with HMAC-SHA-256: they make the passwords and the words of the demo accounts. SHA-256 makes the password of the database role.",
            "One secret, several keys", "Each use has its own key, so that one of them tells nothing about the others")
p.box(28, 170, 250, 110, "APP_SECRET", ["32 characters or more,", "in .env, never in Git"], LIME, ".env")
p.key(222, 236)
for i, (y, use, title, line, how) in enumerate([(130, "database:", "Password of hertz_app", "same sum in migrate.sh and db.ts", "SHA-256"), (270, "demo:…", "Demo accounts", "passwords and 12 words", "HMAC-SHA-256")]):
    p.wire(f"M278 225C360 225 360 {y + 40} 440 {y + 40}", colour=LIME, seconds=2.4, delay=i * 0.5)
    p.wire(f"M690 {y + 40}H820", colour=LILAC, seconds=2, delay=0.6 + i * 0.5)
    p.box(440, y, 250, 80, how, [use], LILAC, code=True)
    p.box(820, y, 372, 80, title, [line], PINK)
p.save("diagrams/one-secret.svg")

# ---------------------------------------------------------------- group roles
p = Picture(1100, 430, "Three steps: a member reads, writes, reacts and sets the timer. A co-admin also adds and removes members and changes the look. The owner also names co-admins and deletes the group.",
            "Three steps in a group", "Each one adds something to the step below")
for i, (title, tag, lines, colour) in enumerate([
        ("Member", "1", ["read, write, react", "set the timer of messages", "leave"], LILAC),
        ("Co-admin", "2", ["add people", "remove members who are not admins", "name, emoji, colour, picture"], PINK),
        ("Owner", "3", ["name co-admins", "remove anybody", "delete the group"], LIME)]):
    x, y = 28 + i * 352, 254 - i * 78
    p.boxes.append(f'<rect x="{x}" y="{y + 132}" width="340" height="{400 - y - 132}" fill="{RAISED}" opacity="0.55"/>')
    p.box(x, y, 340, 136, title, lines, colour, tag, p.turn(i * 1.8, 7.5, 8, 0.3))
p.save("diagrams/group-roles.svg")

# ---------------------------------------------------------------- language
p = Picture(1100, 390, "The cookie of the button comes first, then the language of the browser, then English. The English text is the key of the French one.",
            "Which language does the page speak?", "Decided on the server, before the page leaves")
p.box(28, 110, 290, 100, "1. The language button", ["cookie “lang”, for one year"], LIME)
p.box(28, 250, 290, 100, "2. The browser", ["Accept-Language starts with “fr”"], LILAC)
p.wire("M318 160C370 160 370 215 420 215", colour=LIME, seconds=2.2)
p.wire("M318 300C370 300 370 245 420 245", colour=LILAC, seconds=2.2, delay=0.6)
p.box(420, 175, 250, 110, "t(“Friends”)", ["English is the key,", "so nothing is ever empty"], LILAC)
p.wire("M670 215C720 215 720 160 770 160", colour=LILAC, seconds=2.2, delay=1)
p.wire("M670 245C720 245 720 300 770 300", colour=LIME, seconds=2.2, delay=1.4)
p.box(770, 110, 302, 100, "Friends", ["the key itself"], LILAC, "en", p.turn(0, 3.2, 7))
p.box(770, 250, 302, 100, "Amis", ["from src/i18n/fr.ts"], LIME, "fr", p.turn(3.4, 6.7, 7))
p.save("diagrams/language.svg")

# ---------------------------------------------------------------- tests
p = Picture(1220, 440, "The test starts its own stack on other ports. A real Chromium opens windows for several people. The programs of Supabase run next to Hertz. A stand-in replaces GitHub.",
            "The test plays several people at once", "Its own containers, its own ports, an empty database each time")
p.box(28, 130, 280, 210, "Chromium", ["Alice, Bob, Carol and others,", "each in a window of their own,", "on a computer or a phone.", "", "A fake microphone records", "the voice messages."], LIME, "e2e.mjs")
p.frame(400, 112, 792, 250, "hertz-test", LILAC)
p.wire("M308 200H450", colour=LIME, seconds=2, both=True)
p.wire("M308 300H450", colour=PINK, seconds=2.4, delay=0.5, both=True)
p.box(450, 140, 200, 90, "Hertz", ["https://localhost:8443"], LILAC)
p.box(450, 254, 200, 90, "Mailpit", ["reads the links, 8026"], PINK)
p.wire("M650 185H740", colour=LILAC, seconds=1.8, both=True)
p.wire("M780 230C780 246 700 246 700 275L650 275", colour=PINK, seconds=2)
p.box(740, 140, 420, 90, "Supabase: Auth, PostgreSQL, Storage", ["the published programs; checked: no clear text"], LILAC)
p.wire("M950 230V254", colour=PINK, seconds=1.6, both=True)
p.box(740, 254, 420, 90, "Stand-in", ["plays GitHub, 4000"], PINK)
p.text(28, 405, "At the end, the console of the browser and the log of the server must be clean.", "text", MUTED)
p.save("diagrams/test-stack.svg")

# ---------------------------------------------------------------- sequences
sequence("diagrams/message-sequence.svg", "Ada encrypts and sends. The server checks and stores the envelope, then socket.io passes it to Bob, who opens it.",
         "One message, from Ada to Bob",
         [("Ada’s browser", "private key", LIME), ("Server", "Next.js, socket.io", LILAC), ("PostgreSQL", "rules on each row", PINK), ("Bob’s browser", "private key", LIME)],
         [("n", 0, "new AES key, close the text, sign"), ("a", 0, 1, "sendMessage(envelope)"), ("n", 1, "session, format, 90 per minute"),
          ("a", 1, 2, "send_message() as Ada"), ("n", 2, "is Ada a member?"), ("a", 2, 1, "saved, with a number"),
          ("a", 1, 3, "event “message”: the envelope"), ("n", 3, "check the signature, open the key, open the text"), ("a", 3, 1, "markRead()")])
sequence("diagrams/sign-in-sequence.svg", "The server counts the attempt and asks Supabase, which checks the password with bcrypt and gives two tokens. The browser gets them in a cookie that scripts cannot read. With two-factor sign-in, a code is asked before anything is shown.",
         "Signing in with a password",
         [("Browser", "login form", LIME), ("Hertz", "authActions.ts", LILAC), ("Supabase", "Auth", PINK)],
         [("a", 0, 1, "email, password, form token"), ("n", 1, "form token, then attempts"), ("a", 1, 2, "password, address of the visitor"), ("n", 2, "attempts again, then bcrypt"),
          ("a", 2, 1, "access token, refresh token"), ("a", 1, 0, "cookie __Host-hertz-session"),
          ("f", "only when two-factor sign-in is on"), ("a", 0, 1, "6 digits"), ("n", 1, "never used before?"), ("a", 1, 2, "is the code right?"), ("a", 2, 1, "new tokens, level aal2"), ("a", 1, 0, "conversations")])
sequence("diagrams/oauth-sequence.svg", "Hertz sends the browser to Supabase, which sends it to the service. The service sends it back to Supabase, which reads the identity. The browser returns to Hertz with a code that only works with its own cookie.",
         "Signing in with GitHub, Google, LinkedIn or Facebook",
         [("Browser", "PKCE verifier, cookie", LIME), ("Hertz", "auth/login, callback", LILAC), ("Supabase", "Auth", PINK), ("The service", "GitHub, for example", LILAC)],
         [("a", 0, 1, "click on the button"), ("a", 1, 0, "redirect, PKCE verifier"), ("a", 0, 2, "/auth/v1/authorize"), ("a", 0, 3, "sign in there, and accept"),
          ("a", 0, 2, "/auth/v1/callback, with a code"), ("a", 2, 3, "code, secret"), ("a", 3, 2, "name, picture, email"), ("a", 2, 0, "back, with another code"),
          ("a", 0, 1, "/auth/callback"), ("a", 1, 2, "code, verifier"), ("a", 2, 1, "tokens"), ("a", 1, 0, "session cookie")])

# ---------------------------------------------------------------- the guide of Supabase
p = Picture(1220, 470, "The browsers only speak to Hertz, on your server. Hertz speaks to Supabase: Auth and Storage with the secret key, PostgreSQL with a role of its own.",
            "What is yours, and what is at Supabase", "The browsers have no key of Supabase, and never call it")
p.frame(300, 112, 330, 320, "your server", LILAC)
p.frame(790, 112, 402, 320, "your project on supabase.com", LIME)
p.wire("M218 205H340", colour=LIME, seconds=2, both=True)
p.wire("M218 355C290 355 290 225 340 225", colour=LIME, seconds=2.4, delay=0.6, both=True)
p.wire("M465 250V300", colour=LILAC, seconds=1.6, both=True)
p.wire("M590 335C700 335 700 180 820 180", "secret key", (706, 262), PINK, 2.6, both=True)
p.wire("M590 350C700 350 720 280 820 280", colour=LILAC, seconds=2.4, delay=0.5, both=True)
p.wire("M590 370C700 370 720 380 820 380", "secret key", (706, 404), PINK, 2.6, 1, True)
p.box(28, 150, 190, 100, "Ada", ["her browser holds", "her private key"], LIME)
p.box(28, 305, 190, 100, "Bob", ["his browser holds", "his private key"], LIME)
p.box(340, 150, 250, 100, "Caddy", ["HTTPS"], LILAC, "proxy")
p.box(340, 300, 250, 110, "Next.js, socket.io", ["checks who asks,", "tells who is online"], LILAC, "app")
p.box(820, 140, 342, 80, "Auth", ["accounts, sessions, emails"], PINK)
p.box(820, 240, 342, 80, "PostgreSQL", ["closed envelopes, a rule on each row"], LILAC)
p.box(820, 340, 342, 80, "Storage", ["encrypted photos, files and voices"], PINK)
p.save("diagrams/supabase/architecture.svg")

sequence("diagrams/supabase/session.svg", "Supabase checks the password and gives two tokens, which the browser gets in a cookie. For each page, Hertz checks the signature of the token, then asks the database whether the session still exists.",
         "A token says who, the database says if it still counts",
         [("Browser", "a cookie, no script", LIME), ("Hertz", "sessions.ts", LILAC), ("Supabase Auth", "signs the tokens", PINK), ("PostgreSQL", "auth.sessions", LILAC)],
         [("a", 0, 1, "email, password"), ("a", 1, 2, "signInWithPassword"), ("a", 2, 3, "bcrypt, new session"), ("a", 2, 1, "access, refresh token"), ("a", 1, 0, "cookie"),
          ("f", "then, for each page"), ("a", 0, 1, "cookie"), ("n", 1, "is the signature right?"), ("a", 1, 3, "read_session(): does it still exist?"), ("a", 3, 1, "the person"),
          ("f", "after a sign-out from another device"), ("a", 0, 1, "the same cookie"), ("a", 1, 3, "read_session()"), ("a", 3, 1, "nothing", "bad"), ("a", 1, 0, "sign in again", "bad")])

p = Picture(1220, 330, "Six steps on supabase.com: create the project, copy four values, download the certificate, change the settings of the sign-in, add a mail server, and turn on other services if you want.",
            "Six steps on supabase.com", "The last one is optional")
steps = [("Project", ["name, region,", "password of", "the database"]), ("Values", ["address, secret", "key, host,", "password"]), ("Certificate", ["one file, into", "certificates/", ""]),
         ("Sign-in", ["Site URL,", "10 characters,", "IP forwarding"]), ("Emails", ["your SMTP", "server, two", "templates"]), ("Services", ["Google,", "GitHub…", "optional"])]
for i, (title, lines) in enumerate(steps):
    x = 28 + 197 * i
    if i:
        p.wire(f"M{x - 20} 190H{x}", colour=LIME, seconds=1.4, delay=i * 0.3)
    p.box(x, 115, 177, 150, title, lines, PINK if i == 5 else LILAC, str(i + 1), p.turn(i * 1.4, 10, 10.5, 0.35))
p.save("diagrams/supabase/setup.svg")
