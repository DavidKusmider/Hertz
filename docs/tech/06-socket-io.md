---
title: socket.io
date: 2026-12-22
tags: [hertz, tech-stack, realtime, websocket]
aliases: [WebSocket, Realtime, Live updates, Engine.IO]
---

![socket.io](../assets/banners/tech/socket-io.svg)

# socket.io

[socket.io](https://socket.io/) keeps a connection open between each browser and the server. This is how a message, the three dots of "is typing" and the green dot arrive without reloading the page.

## Polling or a connection that stays open

![With polling the browser asks every two seconds and mostly hears nothing. With a socket the connection stays open and the server writes when needed](../assets/diagrams/tech/socket-io-polling.svg)

<details>
<summary>The same comparison in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Bob’s browser
    participant S as Server
    rect rgb(240, 230, 250)
    Note over B,S: polling
    B->>S: GET /updates
    S-->>B: 200, empty
    B->>S: GET /updates
    S-->>B: 200, empty
    end
    rect rgb(235, 245, 215)
    Note over B,S: WebSocket
    B->>S: one handshake
    S-->>B: event “message”
    S-->>B: event “typing”
    end
```

</details>

With ordinary HTTP, the browser has to ask again and again, and mostly hears "nothing new". With a **WebSocket**, the connection stays open and the server speaks when it has something to say. socket.io adds what a WebSocket does not have:

- **events** with a name, such as `message` or `typing`;
- **rooms**, to speak to a group of connections;
- an automatic **reconnection**, and a way through networks that block WebSockets.

The connection opens in four steps: the browser asks with its cookie, the server checks where the request comes from, then who it is, and finally the connection becomes a WebSocket.

## Rooms

![Ada and Bob are in the room of the conversation Lab, Carol is not and receives nothing](../assets/diagrams/tech/socket-io-rooms.svg)

<details>
<summary>The same rooms in Mermaid</summary>

```mermaid
flowchart LR
    A["Ada"] -->|sendMessage| S["server"]
    S -->|"io.to('g:lab').emit('message')"| R(["room g:lab"])
    R --> A2["Ada, other tab"]
    R --> B["Bob"]
    C["Carol"] --- F(["room g:family"])
```

</details>

A room is an entry in two maps in memory: `Map<room, Set<socketId>>` and its inverse. `io.to(room).emit()` encodes the packet once, then writes it to each socket.

| Room | Members | Used for |
|---|---|---|
| `u:<person>` | Every tab of one person | "Load your lists again" |
| `s:<session>` | Every tab of one device | Revocation of that session |
| `g:<group>` | The members who are connected | A new message |

Two events are sent to **everybody** who is connected: `person` and `person_gone`. They carry the public profile, which any signed-in person can already read.

## From an action to the browsers

A message does not travel **to** the server on the socket. It goes through a [server action](05-nextjs.md#server-actions-are-endpoints), which has the origin check, the limits and the transaction. The socket only spreads the result. From `src/server/actions.ts`:

```ts
db.after(() => live.message(groupId, row, true));
```

And from `src/server/live.ts`:

```ts
/** A message is new, edited, deleted, or has other reactions. */
message: (groupId: string, row: MessageRow, isNew = false) => shared.hertzIo?.to(`g:${groupId}`).emit("message", row, isNew),
```

`db.after` runs after the `COMMIT`. Before it, a client told too early would read the old state, or a message that is then rolled back.

## More technical

[socket.io](https://socket.io/) 4.8 is a protocol of events on top of a transport. Three layers are at work, and each has its own packets:

| Layer | Role | Package |
|---|---|---|
| **WebSocket** (RFC 6455) | A full-duplex stream of messages on one TCP connection | `ws` |
| **Engine.IO** v4 | Handshake, choice of the transport, heartbeat | `engine.io` |
| **Socket.IO** v5 | Namespaces, named events, acknowledgements, rooms | `socket.io` |

A plain WebSocket client cannot talk to a socket.io server without speaking the two upper layers.

### Compared

| | Short polling, 2 s | WebSocket alone | socket.io |
|---|---|---|---|
| Latency | Half the period on average | One-way network time | The same |
| Cost when nothing happens | Headers and TLS records of each request | A ping of a few bytes | 1 byte in each direction every 25 s, plus the framing |
| Reconnection, backoff | Not needed | To write | Built in, with jitter |
| Rooms, events | To write | To write | Built in |
| When a middlebox blocks the upgrade | Works | Fails | Stays on HTTP long-polling |

### The handshake

![A GET with the cookie, the check of the origin, the session, then the upgrade to a WebSocket](../assets/diagrams/tech/socket-io-handshake.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Caddy
    participant H as Hertz (socket.js)
    B->>C: GET /socket.io/?EIO=4&transport=polling + cookie
    C->>H: HTTP/1.1
    H->>H: allowRequest: Origin absent, or ours?
    H-->>B: 0{"sid":…,"upgrades":["websocket"]}
    B->>H: POST 40 (CONNECT to the namespace /)
    H->>H: io.use: session, then the rooms
    H-->>B: 40{"sid":…} or 44{"message":"session"}
    B->>H: GET, Upgrade: websocket
    H-->>B: 101 Switching Protocols
    B->>H: 2probe
    H-->>B: 3probe
    B->>H: 5 (upgrade: the polling stops)
    loop every 25 s
        H-->>B: 2 (ping)
        B->>H: 3 (pong)
    end
```

</details>

These are the real bytes. The first answer of the server of Hertz:

```text
0{"sid":"UyLmLPWV2HiAD44iAAAk","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000}
```

| Engine.IO | Meaning | Socket.IO, after a `4` | Meaning |
|---|---|---|---|
| `0` | open | `0` | CONNECT |
| `1` | close | `1` | DISCONNECT |
| `2`, `3` | ping, pong | `2` | EVENT: `42["typing","<group>"]` |
| `4` | message | `3` | ACK |
| `5` | upgrade | `4` | CONNECT_ERROR |
| `6` | noop | `5`, `6` | binary event, binary ack |

The upgrade itself is a normal HTTP/1.1 exchange. `Sec-WebSocket-Accept` is `base64(SHA-1(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))`: it proves that the server speaks WebSocket, and **authenticates nobody**. The frames from the client are XORed with a random mask of 32 bits. This protects old proxies from cache poisoning. It is not encryption: the confidentiality comes from TLS only.

A dead connection is noticed after `pingInterval + pingTimeout`, 45 seconds at most. Until then, the person still looks online.

### Who may connect

Browsers do **not** apply the same-origin policy to WebSockets. Any page may open one towards Hertz, and the browser may add the cookies: this is *cross-site WebSocket hijacking*. The server has to check `Origin` itself. From `socket.js`:

```js
const io = new Server(server, {
  maxHttpBufferSize: 1000, // browsers only send "typing"
  allowRequest: (req, done) => done(null, req.headers.origin === undefined || req.headers.origin === new URL(SITE).origin),
});
```

- `allowRequest` runs for each Engine.IO request, before a session exists. A wrong origin gets `403`.
- An **absent** origin is accepted: browsers always send it on a WebSocket handshake, so only a program can omit it, and a program has no cookie of the victim. A cross-site `GET` of the polling transport may have none, but `SameSite=Lax` keeps the cookie out of it, and CORS hides the answer.
- `maxHttpBufferSize` closes the connection of whoever sends more than 1000 bytes in a packet.

Then the session is read, once, on the server:

```js
io.use(async (socket, done) => {
  try {
    const account = await readSession(COOKIE, readCookies(socket.handshake.headers.cookie));
    if (account?.status !== "ok" || (online.get(account.id) ?? 0) >= MAX_TABS) throw new Error("refused");
    const { id, session } = account;
    …
    socket.data = {
      id,
      rooms: [`u:${id}`, `s:${session}`, ...groups.map((group) => `g:${group.id}`)],
```

> [!IMPORTANT]
> The **server** computes the rooms, from the database and under row level security. There is no event to join one. A common flaw elsewhere is `socket.on("join", (room) => socket.join(room))`: it gives every conversation to everybody.

Without a session, the client receives `44{"message":"session"}`. The error is the same for every cause.

### The only event of the browser

```mermaid
sequenceDiagram
    participant A as Ada
    participant S as Server
    participant B as Bob
    A->>S: 42["typing", g]
    S->>S: less than 1 s since the last one? drop
    S->>S: is this socket in g:… ? otherwise drop
    S-->>B: 42["typing", g, Ada]
    Note over B: three dots for 4 s
```

From `socket.js`:

```js
socket.on("typing", (groupId) => {
  if (Date.now() - lastTyping < 1000) return;
  lastTyping = Date.now();
  if (socket.rooms.has(`g:${groupId}`)) socket.to(`g:${groupId}`).volatile.emit("typing", groupId, id);
});
```

- The author is `id`, from the closure of the authenticated connection. The client cannot name somebody else.
- `socket.rooms.has` is the authorisation, in constant time and without a query.
- `volatile` drops the packet when the socket is not writable, instead of queueing it.

### In the browser

From `src/app/components/shell/HertzProvider.tsx`:

```ts
connection.on("connect", reloadSoon);
connection.on("changed", reloadSoon);
```

The delivery is **at most once**: what is sent during a cut is lost. The database holds the truth, so each `connect`, the first one or after a cut, loads the lists again. `reloadSoon` groups the calls of 150 ms into one.

### What an attacker looks for

| Attack | State in Hertz |
|---|---|
| Hijacking from another site | `Origin` and `SameSite=Lax`, as above |
| Joining the room of somebody else | No such event |
| A session that was revoked, on a socket that is still open | `live.signOut` disconnects the room `s:<session>`. The session is **not** read again otherwise: a row deleted by hand in the database leaves its socket open until it reconnects |
| Flood | 20 tabs for one person, 1000 bytes for one packet, one `typing` a second. There is no limit on the number of packets, nor on connections without a session: they are closed after 45 seconds (`connectTimeout`) |
| Traffic analysis | TLS hides the content, not the time or the size. An observer of both ends can correlate a sender and a receiver |
| Presence as metadata | Only friends and members of a shared conversation receive `presence` |

> [!WARNING]
> `io.to([]).emit(…)` with an **empty list** targets *everybody*. In `src/server/live.ts`, the function `some` exists for this case.

### More than one process

The rooms are in the memory of one process. Two instances need two things:

1. an **adapter** (Redis, or PostgreSQL with `LISTEN`/`NOTIFY`) that relays each broadcast;
2. **sticky sessions** while polling is allowed: the `sid` is known by one instance only, and another one answers `Session ID unknown`.

### Verify

The handshake by hand, without a browser:

```bash
curl -sk "https://localhost/socket.io/?EIO=4&transport=polling"
```

The origin check (`403`):

```bash
curl -sk -o /dev/null -w "%{http_code}\n" -H "origin: https://evil.example" "https://localhost/socket.io/?EIO=4&transport=polling"
```

And a complete example that prints the raw packets of both layers. Save it as `try-socket.mjs`:

```js run
import { createServer } from "node:http";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";

const server = createServer();
const io = new Server(server);

// The server decides the room, from the identity given at the connection.
const rooms = { ada: "lab", bob: "lab", carol: "family" };
io.use((socket, done) => {
  const { name } = socket.handshake.auth;
  if (!Object.hasOwn(rooms, name)) return done(new Error("session"));
  socket.data.name = name;
  done();
});
io.on("connection", (socket) => {
  const { name } = socket.data;
  socket.join(rooms[name]);
  if (name === "ada") socket.conn.on("packet", ({ type, data }) => console.log(`  packet from ada: ${type} ${data ?? ""}`));
  socket.on("say", (text) => io.to(rooms[name]).emit("message", name, text));
});

server.listen(4567, async () => {
  const people = ["ada", "bob", "carol", "eve"].map((name) => {
    const socket = connect("http://localhost:4567", { auth: { name }, transports: ["websocket"] });
    socket.on("message", (from, text) => console.log(`${name} receives from ${from}: ${text}`));
    socket.on("connect_error", (error) => {
      console.log(`${name} is refused: ${error.message}`);
      socket.disconnect();
    });
    return socket;
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  people[0].emit("say", "hello");
  setTimeout(() => process.exit(), 500);
});
```

Live, in the browser: developer tools, **Network**, **WS**, the line `socket.io`, **Messages**. A `42["message",{…}]` contains the encrypted envelope, and this is all that the server has.

Related: [Architecture](../03-architecture.md#live-updates) · [Node.js](03-nodejs.md) · [Next.js](05-nextjs.md) · [Caddy](02-caddy.md#websocket)
