"""Draws the diagrams of docs/tech: python3 tools/docs/tech.py"""
from draw import LILAC, LIME, MUTED, PINK, Picture, sequence


def flow(name: str, label: str, head: str, sub: str, rows: list, note="", back=False, linked=True):
    """Rows of boxes (title, lines, colour), read from left to right. back: an arrow leads from the end to the start. linked: arrows in between."""
    high = 62 + 20 * max(len(lines) for row in rows for _, lines, _ in row)
    step = high + 52
    p = Picture(1220, 104 + step * len(rows) + (34 if note else 0) + (28 if back else 0), label, head, sub)
    total = 1.6 * sum(len(row) for row in rows)
    at = 0
    for r, row in enumerate(rows):
        y, gap = 104 + step * r, 64
        width = (1164 - gap * (len(row) - 1)) / len(row)
        if r:
            p.wire(f"M1100 {y - 52}V{y - 26}H120V{y}", colour=LIME, seconds=2.6, delay=0.4 * r)
        for i, (title, lines, colour) in enumerate(row):
            x = 28 + (width + gap) * i
            if i and linked:
                p.wire(f"M{x - gap:.0f} {y + high / 2:.0f}H{x:.0f}", colour=LIME, seconds=1.6, delay=0.35 * i)
            p.box(round(x), y, round(width), high, title, lines, colour, "", p.turn(at * 1.6, (at + 1) * 1.6, total, 0.6))
            at += 1
    bottom = 104 + step * len(rows) - 52
    if back:
        p.wire(f"M1100 {bottom}V{bottom + 34}H120V{bottom}", colour=PINK, seconds=3.4, dashed=True)
    if note:
        p.text(28, bottom + (72 if back else 40), note, "text", MUTED)
    p.save(f"diagrams/tech/{name}.svg")


# ---------------------------------------------------------------- socket.io
p = Picture(1220, 420, "With short polling the browser sends a request every two seconds and mostly receives an empty answer. With a WebSocket the connection stays open, and the server writes when there is something to send.",
            "Short polling, or one connection that stays open", "The same two messages, seen from Bob’s browser")
for y, title, colour in ((104, "Short polling, 2 s", PINK), (264, "WebSocket: one TCP connection", LIME)):
    p.box(28, y, 230, 120, "Bob’s browser", ["a request every 2 s" if colour == PINK else "one handshake"], colour)
    p.box(962, y, 230, 120, "Server", ["200, empty" if colour == PINK else "ping: 1 byte, every 25 s"], colour)
    p.text(610, y + 16, title, "small", colour, "middle")
for i in range(3):
    p.wire(f"M258 {134 + 30 * i}H962", colour=PINK, seconds=2, delay=0.65 * i, both=True)
p.wire("M962 324H258", colour=LIME, seconds=3.2, delay=0.8)
p.wires.append('<path d="M258 318H962M258 330H962" stroke="#cdf24e" stroke-width="1.5" stroke-opacity="0.5"/>')
p.save("diagrams/tech/socket-io-polling.svg")

p = Picture(1220, 500, "The server puts each connection in rooms: one for the person, one for the device, one for each conversation. A message goes to one room, so only its members get it.",
            "Rooms decide who hears what", "Ada writes in “Lab”. The server sends one event to one room")
people = [("Ada", "u:ada  s:laptop", 104, LIME), ("Bob", "u:bob  s:phone", 228, LIME), ("Carol", "u:carol  s:laptop", 352, PINK)]
for name, rooms, y, colour in people:
    p.box(28, y, 260, 92, name, [rooms], colour, "", "", True)
p.box(480, 206, 240, 136, "socket.io server", ["io.to(\"g:lab\")", "  .emit(\"message\", …)"], LILAC, "", "", True)
p.box(900, 104, 292, 136, "Room g:lab", ["Ada", "Bob"], LIME)
p.box(900, 304, 292, 136, "Room g:family", ["Carol", "hears nothing of Lab"], PINK)
p.wire("M288 150C400 150 390 250 480 250", "sendMessage", (396, 150), LIME, 2.4)
p.wire("M720 250C810 250 810 172 900 172", "message", (800, 172), LIME, 2.4, 0.8)
p.wire("M900 200C600 480 420 274 288 274", colour=LIME, seconds=3.6, delay=1.4)
p.save("diagrams/tech/socket-io-rooms.svg")

sequence("diagrams/tech/socket-io-handshake.svg", "Engine.IO opens with a GET that carries the cookie. allowRequest checks the origin, io.use reads the session and computes the rooms, then the transport is upgraded to a WebSocket.",
         "The handshake, packet by packet", [("Browser", "io()", LIME), ("Caddy", "HTTPS", LILAC), ("Hertz", "socket.js", PINK)],
         [("a", 0, 2, "GET ?EIO=4&transport=polling + cookie"), ("n", 2, "allowRequest: Origin, or 403"), ("a", 2, 0, "0 {sid, upgrades, pingInterval}"), ("a", 0, 2, "40: CONNECT"),
          ("n", 2, "io.use: session, then the rooms"), ("a", 2, 0, "40 {sid}, or 44: refused"), ("a", 0, 2, "Upgrade: websocket"), ("a", 2, 0, "101 Switching Protocols"),
          ("f", "the connection stays open"), ("a", 2, 0, "2: ping, every 25 s"), ("a", 0, 2, "3: pong"), ("a", 2, 0, "42[\"message\", {…}]")])

# ---------------------------------------------------------------- Node.js
p = Picture(1220, 430, "One thread runs the JavaScript, phase after phase. Sockets are watched by epoll, files and DNS lookups use the pool of four threads. A finished operation puts its callback in the queue of a phase.",
            "The event loop of libuv", "Nothing else runs while a callback runs: a slow one blocks everybody")
p.box(28, 130, 250, 220, "Ready callbacks", ["request of Ada", "packet “typing”", "rows from PostgreSQL", "answer of Auth"], LILAC)
p.box(440, 130, 300, 220, "One turn, one thread", ["timers", "poll: sockets, files", "check: setImmediate", "close"], LIME)
p.box(902, 130, 290, 220, "Outside", ["epoll: every socket", "pool of 4 threads:", "  files, DNS lookup"], PINK)
p.wire("M278 200H440", colour=LIME, seconds=1.4)
p.wire("M740 200H902", "start", (821, 186), PINK, 1.8, 0.4)
p.wire("M1040 350V394H150V350", "done: the callback is queued. Between two callbacks: nextTick, then promises", (600, 392), LILAC, 4, 0.8)
p.save("diagrams/tech/nodejs.svg")

# ---------------------------------------------------------------- Next.js, React, TypeScript
sequence("diagrams/tech/nextjs.svg", "src/proxy.ts creates the nonce and checks the origin. The server sends HTML and the RSC payload. A click sends a POST with the header Next-Action, an endpoint that anybody can call.",
         "One GET, then one server action", [("Browser", "client components", LIME), ("Next.js", "proxy.ts, then the page", LILAC), ("PostgreSQL", "through pg", PINK)],
         [("a", 0, 1, "GET /conversations + cookie"), ("n", 1, "new nonce, then getAccount()"), ("a", 1, 2, "getSnapshot(), under RLS"), ("a", 1, 0, "HTML + RSC payload + CSP"),
          ("n", 0, "hydration"), ("f", "a click on Send"), ("a", 0, 1, "POST, Next-Action: id"), ("n", 1, "Origin, format, session, limit"), ("a", 1, 2, "one transaction"), ("a", 1, 0, "RSC stream: { error: null, row }")])
flow("react", "An event queues a state change. React renders the component again, compares the two trees by type and key, commits the difference to the DOM, then runs the effects.",
     "Render, compare, commit", "The render can be interrupted. The commit cannot", [[
         ("Event", ["a click, or a packet", "of socket.io"], LIME), ("setState", ["queued, batched,", "a new reference"], LILAC),
         ("Render", ["pure function,", "returns a tree"], LILAC), ("Reconcile", ["position, type", "and key"], LILAC), ("Commit", ["textContent, then", "the effects"], LIME)]], back=True)
p = Picture(1220, 420, "Two separate paths. tsc checks the types of the whole program and writes nothing. SWC, or Node.js itself, removes the types without checking them. Only the JavaScript runs.",
            "One path checks, the other one runs", "Nothing links the two, except a build that stops on an error")
p.box(28, 180, 300, 110, "Source", ["groupId: string", "body: MessageBody"], LIME, "", "", True)
p.box(460, 104, 330, 110, "tsc --noEmit", ["reads the whole program,", "writes no file"], PINK)
p.box(460, 262, 330, 110, "Types erased", ["SWC in Next.js, amaro in Node.js:", "one file at a time, no check"], LILAC)
p.box(922, 104, 270, 110, "Errors", ["the build stops"], PINK)
p.box(922, 262, 270, 110, "JavaScript", ["groupId can be anything"], LIME)
p.wire("M328 235C395 235 395 159 460 159", colour=PINK, seconds=2)
p.wire("M328 235C395 235 395 317 460 317", colour=LIME, seconds=2, delay=0.5)
p.wire("M790 159H922", colour=PINK, seconds=1.6, delay=0.8)
p.wire("M790 317H922", colour=LIME, seconds=1.6, delay=1.1)
p.save("diagrams/tech/typescript.svg")

# ---------------------------------------------------------------- the look
flow("tailwind-css", "At build time, Tailwind scans the source as text and writes one rule for each class. The rule reads a custom property, which the browser resolves from the look and the theme.",
     "From a class to a pixel", "The build knows the names. The browser resolves the values", [[
         ("className", ["\"bg-surface p-5\"", "in a .tsx file"], LIME), ("Tailwind", ["scans src/app as text,", "at build time"], LILAC),
         ("CSS", [".bg-surface { background-", "color: var(--surface) }"], LILAC), ("theme.css", ["day: #ffffff", "night: #211235"], PINK)]])
p = Picture(1220, 420, "While the dialog is open, Tab goes round inside it, Escape closes it, and the focus returns to the button that opened it.",
            "The contract of a modal dialog", "role=dialog, aria-modal, aria-labelledby, and the focus")
p.box(28, 150, 280, 120, "Siblings of the portal", ["inert: no click, no focus,", "no screen reader"], LILAC)
p.frame(440, 104, 420, 270, "the dialog", LIME)
for i, words in enumerate(("Close", "Group name", "Save")):
    p.box(490, 128 + 80 * i, 320, 56, words, [], LIME, "Tab", p.turn(i * 1.4, (i + 1) * 1.4, 4.2, 0.45))
p.wire("M810 320C905 320 905 156 810 156", colour=LIME, seconds=2.2)
p.wire("M440 240H308", "Escape", (374, 226), PINK, 2)
p.box(950, 150, 242, 120, "Sentinels", ["at both ends: they", "send the focus back"], LILAC)
p.save("diagrams/tech/headless-ui.svg")
flow("small-libraries", "clsx and react-icons are pure functions. react-hot-toast writes styles at run time and needs the nonce of the page.",
     "Three dependencies, and what they can touch", "In the browser, each one runs in the origin that holds the keys", [[("clsx", ["strings in,", "a string out"], LILAC), ("react-icons", ["inline SVG,", "no request"], LILAC),
                                         ("react-hot-toast", ["writes a <style>:", "needs the nonce"], PINK)]], linked=False)

# ---------------------------------------------------------------- cryptography
p = Picture(1220, 430, "The page holds a handle to the key. It can ask the browser to use the key, but nothing gives the bytes back.",
            "A key that can be used, but not read", "extractable: false")
p.box(28, 130, 320, 210, "The script of the page", ["crypto.subtle.decrypt(…)", "", "crypto.subtle", "  .exportKey(…)"], LIME, "", "", True)
p.box(480, 130, 280, 210, "CryptoKey", ["type: private", "extractable: false", "usages: decrypt"], LILAC, "", "", True)
p.box(892, 130, 300, 210, "Native code", ["the key material,", "outside of the", "JavaScript heap"], PINK)
p.key(1130, 296, PINK)
p.wire("M348 184H480", "allowed", (414, 170), LIME, 1.8, both=True)
p.wire("M760 184H892", colour=LIME, seconds=1.8, delay=0.5, both=True)
p.wire("M348 292H480", "refused", (414, 278), PINK, 1.8, 0.4)
p.text(28, 392, "An injected script can use the key as an oracle, not copy it. The disk is another matter: see IndexedDB.", "text", MUTED)
p.save("diagrams/tech/web-crypto.svg")
flow("crypto-libraries", "128 random bits get a checksum of 4 bits. The 132 bits are cut into 12 parts of 11 bits, and each part is the number of a word in a list of 2048.",
     "128 bits of entropy as 12 words", "The encoding of BIP-39. The key then comes from HKDF, not from PBKDF2", [[
         ("128 random bits", ["16 bytes from", "crypto.getRandomValues"], LIME), ("+ 4 bits", ["the start of their", "SHA-256: a checksum"], LILAC),
         ("12 parts of 11 bits", ["each one is a number", "from 0 to 2047"], LILAC), ("12 words", ["from a public list", "of 2048 words"], LIME)]])
flow("indexeddb", "Open the database, start a transaction on one store, ask for a key, and wait for the transaction to complete.",
     "One transaction", "Isolated by origin. Not encrypted on the disk", [[
         ("open(\"hertz\", 1)", ["creates the stores at", "the first visit"], LILAC), ("transaction", ["on one store,", "to read or to write"], LILAC),
         ("get, put, delete", ["identities, signals"], LIME), ("complete", ["committed: only now", "resolve the promise"], LIME)]])
p = Picture(1220, 440, "The sound of the microphone goes two ways: a recorder makes the file, an analyser gives the height of the wave. The file is encrypted before it leaves.",
            "One microphone, two uses", "Nothing leaves the browser before Send, and then only encrypted")
p.box(28, 180, 220, 110, "getUserMedia", ["asks for permission,", "gives a stream"], LIME)
p.box(360, 104, 260, 110, "MediaRecorder", ["compresses the voice", "AAC or Opus, 32 kbit/s"], LILAC)
p.box(360, 262, 260, 110, "AnalyserNode", ["loudness, every", "80 milliseconds"], LILAC)
p.box(732, 104, 200, 110, "AES-256-GCM", ["encrypts the file"], PINK)
p.box(732, 262, 200, 110, "48 bars", ["the wave you see"], LIME)
p.box(1012, 104, 180, 110, "Server", ["opaque bytes"], PINK)
p.wire("M248 235C305 235 305 159 360 159", colour=LIME, seconds=2)
p.wire("M248 235C305 235 305 317 360 317", colour=LIME, seconds=2, delay=0.5)
p.wire("M620 159H732", colour=LILAC, seconds=1.6, delay=0.6)
p.wire("M620 317H732", colour=LILAC, seconds=1.6, delay=0.9)
p.wire("M932 159H1012", colour=PINK, seconds=1.6, delay=1.2)
p.save("diagrams/tech/web-audio.svg")

# ---------------------------------------------------------------- data
sequence("diagrams/tech/postgresql.svg", "The site opens a transaction, takes the role authenticated and sets the claims with set_config. The rewriter adds the policies to each query. The commit removes the settings.",
         "One transaction, in the name of Ada", [("Hertz", "asPerson()", LIME), ("PostgreSQL", "roles and rules", LILAC), ("Table message", "row level security", PINK)],
         [("a", 0, 1, "begin"), ("a", 0, 1, "set_config(role, claims)"), ("a", 0, 1, "select … from message"), ("n", 1, "rewriter: + session_ok(), is_group_member()"),
          ("a", 1, 2, "read the rows that pass"), ("a", 1, 0, "rows of Ada"), ("a", 0, 1, "commit: the settings end")])
p = Picture(1220, 430, "Fifty requests share ten connections. Each takes one for the time of a transaction, then gives it back.",
            "A pool of 10 clients", "The identity lasts for a transaction, never for a connection")
p.box(28, 130, 260, 220, "Requests", ["Ada: send", "Bob: open a page", "Carol: react", "…", "wait 5 s, then an error"], LIME)
p.frame(410, 118, 400, 244, "pool, 10 at most", LILAC)
for i in range(4):
    p.box(440, 138 + 54 * i, 340, 46, f"connection {i + 1}" if i < 3 else "… 10", [], LILAC, "busy" if i < 3 else "free", p.turn(i * 1.1, (i + 1) * 1.1 + 0.9, 5.4, 0.45))
p.box(932, 130, 260, 220, "PostgreSQL", ["one backend process", "for each connection,", "max_connections:", "100"], PINK)
for i in range(3):
    p.wire(f"M288 {161 + 54 * i}H440", colour=LIME, seconds=1.8, delay=0.5 * i, both=True)
    p.wire(f"M780 {161 + 54 * i}H932", colour=PINK, seconds=1.8, delay=0.5 * i + 0.3, both=True)
p.save("diagrams/tech/pg.svg")

# ---------------------------------------------------------------- services
p = Picture(1220, 440, "Each instruction of the Dockerfile makes a layer. When only the code changes, the layers before it come from the cache.",
            "Content-addressed layers, then isolated processes", "One line of code changed: one layer has a new digest")
layers = [("COPY src", "changed", PINK), ("npm ci", "cached: same digest of its inputs", LILAC), ("COPY package-lock.json", "cached", LILAC), ("node:26-alpine", "cached: base image", LILAC)]
for i, (title, line, colour) in enumerate(layers):
    p.box(28, 100 + 78 * i, 560, 66, title, [], colour, line, p.turn(0, 2.6, 7, 0.6) if not i else "")
p.wire("M588 133H740", colour=PINK, seconds=1.8)
p.wire("M588 290C660 290 660 170 740 170", colour=LILAC, seconds=2.2, delay=0.5)
p.box(740, 100, 452, 100, "OCI manifest", ["digests of the config and of the layers"], LIME)
p.wire("M960 200V262", colour=LIME, seconds=1.4, delay=0.8)
p.box(740, 262, 452, 150, "runc: a process of your kernel", ["namespaces, cgroup, capabilities, seccomp", "overlayfs: the layers, plus a writable one"], LIME)
p.save("diagrams/tech/docker.svg")
sequence("diagrams/tech/caddy.svg", "Caddy orders a certificate with ACME, answers a challenge, and finalises with a CSR. The private key never leaves the server. Then it ends TLS and speaks HTTP/1.1 to the application.",
         "ACME, then TLS termination", [("Browser", "https://…", LIME), ("Caddy", "ports 80 and 443", LILAC), ("Let’s Encrypt", "free authority", PINK), ("Hertz", "app:3000", LIME)],
         [("f", "once, and again before it expires"), ("a", 1, 2, "newOrder: my domain"), ("a", 2, 1, "challenge: tls-alpn-01 or http-01"), ("a", 1, 2, "finalize: the CSR"), ("a", 2, 1, "certificate chain"),
          ("f", "each visit"), ("a", 0, 1, "TLS 1.3, HTTP/2"), ("a", 1, 3, "HTTP/1.1 on the bridge")])
p = Picture(1220, 430, "Hertz uses Auth and Storage through supabase-js, and PostgreSQL through pg. Auth and Storage keep their data in the same PostgreSQL. The Data API and Realtime are not used.",
            "Several services, one database", "The secret key ignores every policy. The role hertz_app has no table")
p.box(28, 170, 220, 130, "Hertz", ["the server only:", "the browser has", "no key"], LIME)
p.wire("M248 200C330 200 330 150 420 150", "supabase-js", (336, 150), LIME, 2.2, both=True)
p.wire("M248 235H420", "supabase-js", (336, 240), LIME, 2.2, 0.4, True)
p.wire("M248 275C330 275 300 372 420 372H870V330", "pg, plain SQL", (560, 378), LIME, 3.2, 0.8, True)
p.wire("M700 150C790 150 790 190 860 190", colour=PINK, seconds=2, delay=0.6, both=True)
p.wire("M700 235H860", colour=PINK, seconds=2, delay=0.9, both=True)
p.box(420, 105, 280, 84, "Auth", ["accounts, sessions, emails"], PINK)
p.box(420, 200, 280, 84, "Storage", ["the bytes of the files"], PINK)
p.box(860, 105, 332, 225, "PostgreSQL", ["auth: accounts, sessions", "storage: list of the files", "public: messages, groups", "", "one rule per table:", "you see only your rows"], LILAC)
p.text(28, 412, "Data API and Realtime stand next to them. Hertz does not use them.", "text", MUTED)
p.save("diagrams/tech/supabase.svg")
flow("eslint", "The parser makes a syntax tree and its scopes. Each rule visits the types of nodes that it knows, and reports a line.",
     "Visitors on a syntax tree", "One file at a time: no data flow between files", [[
         ("useEffect(…, [])", ["one line of code"], LIME), ("Tree and scopes", ["CallExpression,", "references"], LILAC),
         ("Visitors", ["exhaustive-deps: a", "reference not listed?"], LILAC), ("A report", ["file, line, rule"], PINK)]])
flow("playwright", "The test finds a button by its name, waits until it can be clicked, clicks, and then waits for the result to appear in the window of another person.",
     "From a locator to an assertion", "One isolated context for each person: cookies, IndexedDB, permissions", [[
         ("Test", ["getByRole(\"button\",", "{ name: \"Send\" })"], LIME), ("Actionability", ["visible, stable, enabled,", "hit test: then retry"], LILAC),
         ("Input event", ["DevTools protocol,", "context of Alice"], LILAC), ("Assertion", ["retried, in the", "context of Bob"], LIME)]])
