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
p = Picture(1220, 420, "With plain HTTP the browser asks again and again and mostly hears no. With a socket the line stays open, and the server speaks when there is something to say.",
            "Asking again and again, or keeping the line open", "The same two messages, seen from Bob’s browser")
for y, title, colour in ((104, "Plain HTTP: polling", PINK), (264, "socket.io: one open line", LIME)):
    p.box(28, y, 230, 120, "Bob’s browser", ["asks every 2 seconds" if colour == PINK else "connects once"], colour)
    p.box(962, y, 230, 120, "Server", ["mostly says “nothing”" if colour == PINK else "speaks when needed"], colour)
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

sequence("diagrams/tech/socket-io-handshake.svg", "The first request is plain HTTP and carries the cookie. The server checks the origin and the session, then the line is upgraded to a WebSocket and stays open.",
         "How the line opens", [("Browser", "io()", LIME), ("Caddy", "HTTPS", LILAC), ("Hertz", "socket.js", PINK)],
         [("a", 0, 2, "GET /socket.io/ with the cookie"), ("n", 2, "allowRequest: our own origin?"), ("a", 2, 0, "id of the connection"),
          ("n", 2, "io.use: session, then the list of rooms"), ("a", 0, 2, "Upgrade: websocket"), ("a", 2, 0, "101 Switching Protocols"),
          ("f", "the line stays open"), ("a", 2, 0, "ping, every 25 s"), ("a", 0, 2, "pong"), ("a", 2, 0, "event “message”")])

# ---------------------------------------------------------------- Node.js
p = Picture(1220, 430, "One thread runs the JavaScript. Slow work is given away to the system. When it is done, a callback waits in a queue until the thread is free.",
            "One thread that never waits", "A slow database does not stop the other people")
p.box(28, 130, 250, 220, "Queue", ["Ada: send a message", "Bob: open a page", "Carol: “typing”", "database answered Ada"], LILAC)
p.box(440, 130, 300, 220, "The event loop", ["takes one task,", "runs its JavaScript,", "starts the slow part,", "takes the next one"], LIME)
p.box(902, 130, 290, 220, "The system", ["PostgreSQL answers", "a file is read", "a socket receives data", "Supabase answers"], PINK)
p.wire("M278 200H440", colour=LIME, seconds=1.4)
p.wire("M740 200H902", "slow work", (821, 186), PINK, 1.8, 0.4)
p.wire("M1040 350V394H150V350", "done: a callback joins the queue", (600, 392), LILAC, 4, 0.8)
p.save("diagrams/tech/nodejs.svg")

# ---------------------------------------------------------------- Next.js, React, TypeScript
sequence("diagrams/tech/nextjs.svg", "The server renders the page with its data and sends HTML. The browser then loads the client components. A click calls a server action, which is an ordinary function on the server.",
         "One page, then one click", [("Browser", "client components", LIME), ("Next.js", "server components", LILAC), ("PostgreSQL", "through pg", PINK)],
         [("a", 0, 1, "GET /conversations"), ("n", 1, "layout.tsx runs on the server"), ("a", 1, 2, "getSnapshot()"), ("a", 1, 0, "HTML, ready to read"),
          ("n", 0, "hydration: the buttons now work"), ("f", "a click on Send"), ("a", 0, 1, "sendMessage(…): a server action"), ("a", 1, 2, "one transaction"), ("a", 1, 0, "{ error: null, row }")])
flow("react", "A click changes the state. React calls the component again, compares the result with the last one, and touches only what is different.",
     "The circle of React", "You describe the screen. React finds what to change", [[
         ("An event", ["a click, or a message", "from socket.io"], LIME), ("State", ["setSnapshot(…)", "always a new value"], LILAC),
         ("Render", ["runs the component", "again: a new tree"], LILAC), ("Compare", ["old and new tree:", "one line is different"], LILAC), ("Page", ["only that line", "is touched"], LIME)]], back=True)
flow("typescript", "The types are checked once, by the developer or the build. Then they are removed, and plain JavaScript runs.",
     "Types help, then disappear", "", [[("Your code", ["live.message(id, row)", "with its types"], LIME), ("tsc --noEmit", ["does the number of", "arguments fit? the types?"], PINK),
                                       ("Types removed", ["by Next.js, or by Node.js", "itself for socket.js"], LILAC), ("JavaScript", ["what really runs"], LIME)]])

# ---------------------------------------------------------------- the look
flow("tailwind-css", "Tailwind reads the code, writes one rule for each class it finds, and the rule points to a variable. The theme changes the variable.",
     "From a class to a colour", "The build knows the classes. The page knows the colours", [[
         ("className", ["\"bg-surface p-5\"", "in a .tsx file"], LIME), ("Tailwind", ["reads src/app, and keeps", "only the classes in use"], LILAC),
         ("CSS", [".bg-surface { background-", "color: var(--surface) }"], LILAC), ("theme.css", ["day: #ffffff", "night: #211235"], PINK)]])
p = Picture(1220, 420, "While the dialog is open, Tab goes round inside it, Escape closes it, and the focus returns to the button that opened it.",
            "What a dialog has to do", "Headless UI brings the behaviour. Hertz brings the look")
p.box(28, 150, 280, 120, "The page behind", ["cannot be clicked", "nor read by a screen reader"], LILAC)
p.frame(440, 104, 420, 270, "the dialog", LIME)
for i, words in enumerate(("Close", "Group name", "Save")):
    p.box(490, 128 + 80 * i, 320, 56, words, [], LIME, "Tab", p.turn(i * 1.4, (i + 1) * 1.4, 4.2, 0.45))
p.wire("M810 320C905 320 905 156 810 156", colour=LIME, seconds=2.2)
p.wire("M440 240H308", "Escape", (374, 226), PINK, 2)
p.box(950, 150, 242, 120, "For free", ["focus kept inside,", "then given back"], LILAC)
p.save("diagrams/tech/headless-ui.svg")
flow("small-libraries", "clsx joins class names, react-icons draws, react-hot-toast tells.",
     "Three helpers, one job each", "", [[("clsx", ["joins class names", "with conditions"], LILAC), ("react-icons", ["icons as components,", "only those imported"], LILAC),
                                         ("react-hot-toast", ["one short message", "that goes away"], LILAC)]], linked=False)

# ---------------------------------------------------------------- cryptography
p = Picture(1220, 430, "The page holds a handle to the key. It can ask the browser to use the key, but nothing gives the bytes back.",
            "A key that can be used, but not read", "extractable: false")
p.box(28, 130, 320, 210, "The script of the page", ["crypto.subtle.decrypt(…)", "", "crypto.subtle", "  .exportKey(…)"], LIME, "", "", True)
p.box(480, 130, 280, 210, "CryptoKey", ["type: private", "extractable: false", "usages: decrypt"], LILAC, "", "", True)
p.box(892, 130, 300, 210, "Inside the browser", ["the bytes of the key,", "and the native code", "that uses them"], PINK)
p.key(1130, 296, PINK)
p.wire("M348 184H480", "yes", (414, 170), LIME, 1.8, both=True)
p.wire("M760 184H892", colour=LIME, seconds=1.8, delay=0.5, both=True)
p.wire("M348 292H480", "refused", (414, 278), PINK, 1.8, 0.4)
p.text(28, 392, "A malicious script could use the key while the page is open. It could not take it away.", "text", MUTED)
p.save("diagrams/tech/web-crypto.svg")
flow("crypto-libraries", "128 random bits get a checksum of 4 bits. The 132 bits are cut into 12 parts of 11 bits, and each part is the number of a word in a list of 2048.",
     "How 12 words hold a key", "BIP-39, with @scure/bip39", [[
         ("128 random bits", ["16 bytes from", "crypto.getRandomValues"], LIME), ("+ 4 bits", ["the start of their", "SHA-256: a checksum"], LILAC),
         ("12 parts of 11 bits", ["each one is a number", "from 0 to 2047"], LILAC), ("12 words", ["from a public list", "of 2048 words"], LIME)]])
flow("indexeddb", "Open the database, start a transaction on one store, ask for a key, and wait for the transaction to complete.",
     "One small transaction", "The keys stay in this browser, for this site only", [[
         ("open(\"hertz\", 1)", ["creates the stores at", "the first visit"], LILAC), ("transaction", ["on one store,", "to read or to write"], LILAC),
         ("get, put, delete", ["identities, signals"], LIME), ("complete", ["saved: only now", "is it certain"], LIME)]])
p = Picture(1220, 440, "The sound of the microphone goes two ways: a recorder makes the file, an analyser gives the height of the wave. The file is encrypted before it leaves.",
            "One microphone, two uses", "Nothing leaves the browser before Send, and then only encrypted")
p.box(28, 180, 220, 110, "getUserMedia", ["asks for permission,", "gives a stream"], LIME)
p.box(360, 104, 260, 110, "MediaRecorder", ["compresses the voice", "AAC or Opus, 32 kbit/s"], LILAC)
p.box(360, 262, 260, 110, "AnalyserNode", ["loudness, every", "80 milliseconds"], LILAC)
p.box(732, 104, 200, 110, "AES-256-GCM", ["encrypts the file"], PINK)
p.box(732, 262, 200, 110, "48 bars", ["the wave you see"], LIME)
p.box(1012, 104, 180, 110, "Server", ["stores noise"], PINK)
p.wire("M248 235C305 235 305 159 360 159", colour=LIME, seconds=2)
p.wire("M248 235C305 235 305 317 360 317", colour=LIME, seconds=2, delay=0.5)
p.wire("M620 159H732", colour=LILAC, seconds=1.6, delay=0.6)
p.wire("M620 317H732", colour=LILAC, seconds=1.6, delay=0.9)
p.wire("M932 159H1012", colour=PINK, seconds=1.6, delay=1.2)
p.save("diagrams/tech/web-audio.svg")

# ---------------------------------------------------------------- data
sequence("diagrams/tech/postgresql.svg", "The site opens a transaction, takes the role authenticated and says who asks. Every rule then applies. The commit saves everything at once.",
         "One transaction, in the name of Ada", [("Hertz", "asPerson()", LIME), ("PostgreSQL", "roles and rules", LILAC), ("Table message", "one rule per action", PINK)],
         [("a", 0, 1, "begin"), ("a", 0, 1, "role = authenticated, claims = Ada"), ("a", 0, 1, "select … from message"), ("n", 1, "for each row: is Ada a member?"),
          ("a", 1, 2, "read the rows that pass"), ("a", 1, 0, "her messages, nothing else"), ("a", 0, 1, "commit: the role is forgotten")])
p = Picture(1220, 430, "Fifty requests share ten connections. Each takes one for the time of a transaction, then gives it back.",
            "A pool of connections", "Opening a connection is slow. Sharing is fast")
p.box(28, 130, 260, 220, "Requests", ["Ada: send", "Bob: open a page", "Carol: react", "…", "the others wait a moment"], LIME)
p.frame(410, 118, 400, 244, "pool, 10 at most", LILAC)
for i in range(4):
    p.box(440, 138 + 54 * i, 340, 46, f"connection {i + 1}" if i < 3 else "… 10", [], LILAC, "busy" if i < 3 else "free", p.turn(i * 1.1, (i + 1) * 1.1 + 0.9, 5.4, 0.45))
p.box(932, 130, 260, 220, "PostgreSQL", ["one process for", "each connection:", "too many would", "eat the memory"], PINK)
for i in range(3):
    p.wire(f"M288 {161 + 54 * i}H440", colour=LIME, seconds=1.8, delay=0.5 * i, both=True)
    p.wire(f"M780 {161 + 54 * i}H932", colour=PINK, seconds=1.8, delay=0.5 * i + 0.3, both=True)
p.save("diagrams/tech/pg.svg")

# ---------------------------------------------------------------- services
p = Picture(1220, 440, "Each instruction of the Dockerfile makes a layer. When only the code changes, the layers before it come from the cache.",
            "Layers: only what changed is made again", "You change one line of code, then build again")
layers = [("COPY src", "changed", PINK), ("npm ci", "cached: package-lock.json is the same", LILAC), ("COPY package-lock.json", "cached", LILAC), ("node:26-alpine", "cached: a small Linux with Node.js", LILAC)]
for i, (title, line, colour) in enumerate(layers):
    p.box(28, 100 + 78 * i, 560, 66, title, [], colour, line, p.turn(0, 2.6, 7, 0.6) if not i else "")
p.wire("M588 133H740", colour=PINK, seconds=1.8)
p.wire("M588 290C660 290 660 170 740 170", colour=LILAC, seconds=2.2, delay=0.5)
p.box(740, 100, 452, 100, "Image", ["read-only, the same on every computer"], LIME)
p.wire("M960 200V262", colour=LIME, seconds=1.4, delay=0.8)
p.box(740, 262, 452, 150, "Containers", ["a process, shut in with its own files and network", "deleted without regret: the data is in a volume"], LIME)
p.save("diagrams/tech/docker.svg")
sequence("diagrams/tech/caddy.svg", "Caddy asks Let’s Encrypt for a certificate, proves that it controls the domain, and installs it. Then it receives HTTPS and passes plain HTTP to the application.",
         "A certificate, without doing anything", [("Browser", "https://…", LIME), ("Caddy", "ports 80 and 443", LILAC), ("Let’s Encrypt", "free authority", PINK), ("Hertz", "app:3000", LIME)],
         [("f", "once, and again before it expires"), ("a", 1, 2, "a certificate for my domain?"), ("a", 2, 1, "prove it: answer on port 443"), ("a", 1, 2, "proof"), ("a", 2, 1, "certificate, 90 days"),
          ("f", "each visit"), ("a", 0, 1, "HTTPS"), ("a", 1, 3, "HTTP, inside Docker only")])
p = Picture(1220, 430, "Hertz uses Auth and Storage through supabase-js, and PostgreSQL through pg. Auth and Storage keep their data in the same PostgreSQL. The Data API and Realtime are not used.",
            "Several services, one database", "A query can join an account, a message and a file")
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
flow("eslint", "ESLint turns the code into a tree. Each rule looks at the kinds of nodes it knows, and reports a line.",
     "Rules that walk through a tree", "The code is read, never run", [[
         ("useEffect(…, [])", ["one line of code"], LIME), ("A tree", ["a call, its name,", "its two arguments"], LILAC),
         ("The rules", ["exhaustive-deps: is a", "value missing in the list?"], LILAC), ("A report", ["file, line, and why"], PINK)]])
flow("playwright", "The test finds a button by its name, waits until it can be clicked, clicks, and then waits for the result to appear in the window of another person.",
     "The test clicks like a person", "", [[
         ("Test", ["getByRole(\"button\",", "{ name: \"Send\" })"], LIME), ("Wait", ["visible, still, enabled?", "tried again by itself"], LILAC),
         ("Chromium", ["a real click in", "Alice’s window"], LILAC), ("Check", ["the text appears in", "Bob’s window"], LIME)]])
