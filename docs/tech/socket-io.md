---
title: socket.io
date: 2026-12-22
tags: [hertz, tech-stack, realtime, websocket]
aliases: [Realtime, WebSocket, Live updates]
---

![socket.io](../assets/banners/tech/socket-io.svg)

# socket.io

[socket.io](https://socket.io/) keeps **one line open** between a browser and the server. Both sides can speak at any time.
Hertz uses version 4.8: `socket.io` on the server, `socket.io-client` in the browser.

## The problem it solves

With plain HTTP, only the browser can start a conversation. To know if a message has arrived, it has to ask again and again.

![With polling the browser asks every two seconds and mostly hears nothing. With a socket the line stays open and the server speaks when needed](../assets/diagrams/tech/socket-io-polling.svg)

The same idea in Mermaid:

```mermaid
sequenceDiagram
    participant B as Bob’s browser
    participant S as Server
    rect rgb(240, 230, 250)
    Note over B,S: polling
    B->>S: anything new?
    S-->>B: no
    B->>S: anything new?
    S-->>B: no
    end
    rect rgb(235, 245, 215)
    Note over B,S: socket.io
    B->>S: connect, once
    S-->>B: event “message”
    S-->>B: event “typing”
    end
```

| | Polling every 2 s | WebSocket alone | socket.io |
|---|---|---|---|
| Delay | Up to 2 s | None | None |
| Requests without a use | Many | None | None |
| Connects again after a cut | Not needed | You write it | Built in |
| Named events, rooms | You write it | You write it | Built in |
| Works when WebSocket is blocked | Yes | No | Yes, it stays on HTTP |

## Five words to know

| Word | Meaning | In Hertz |
|---|---|---|
| **Socket** | One open connection: one tab of one person | `socket.data.id` is the person |
| **Event** | A name and some values | `message`, `typing`, `presence`… |
| **`emit` / `on`** | To send an event, to receive one | `connection.on("message", …)` |
| **Room** | A label that the server puts on sockets | `g:<group>`: the members of a conversation |
| **Middleware** | A check before the connection is accepted | `io.use(…)` reads the session |

## How the line opens

![A plain request with the cookie, the checks of the origin and the session, then the upgrade to a WebSocket](../assets/diagrams/tech/socket-io-handshake.svg)

The same steps in Mermaid:

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Caddy
    participant H as Hertz (socket.js)
    B->>C: GET /socket.io/ + cookie (HTTPS)
    C->>H: the same request (HTTP)
    H->>H: allowRequest: our own origin?
    H-->>B: id of the connection
    H->>H: io.use: session, then the list of rooms
    B->>H: Upgrade: websocket
    H-->>B: 101 Switching Protocols
    loop every 25 s
        H-->>B: ping
        B->>H: pong
    end
```

1. The first request is normal HTTP. The browser adds the session cookie by itself, because the address is the same as the one of the site.
2. The server checks two things: where the page comes from, and who the person is.
3. The connection is then **upgraded** to a WebSocket. If a company network forbids it, socket.io stays on HTTP and still works.
4. The server sends a small *ping* every 25 seconds. Without an answer, it knows that the person has gone.

## In Hertz: the server

Next.js and socket.io share one HTTP server. From `socket.js`:

```js
const server = createServer((req, res) => handle(req, res));
const io = new Server(server, {
  maxHttpBufferSize: 1000, // browsers only send "typing"
  allowRequest: (req, done) => done(null, req.headers.origin === undefined || req.headers.origin === new URL(SITE).origin),
});
```

- `createServer` gives every normal request to Next.js. socket.io takes the ones that start with `/socket.io/`.
- `maxHttpBufferSize`: nobody can send more than 1000 bytes in one event.
- `allowRequest` refuses the page of another site.

Then comes the check of the person, and the choice of the rooms:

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
> The **server** chooses the rooms, from the database. A browser cannot ask to join a room: there is no event for that.

## Rooms

![Ada and Bob are in the room of the conversation Lab, Carol is not and hears nothing](../assets/diagrams/tech/socket-io-rooms.svg)

The same idea in Mermaid:

```mermaid
flowchart LR
    A["Ada"] -->|sendMessage| S["server"]
    S -->|"io.to('g:lab').emit('message')"| R(["room g:lab"])
    R --> A2["Ada, other tab"]
    R --> B["Bob"]
    C["Carol"] --- F(["room g:family"])
```

| Room | Who is in it | Example of use |
|---|---|---|
| `u:<person>` | Every tab of one person | "Your lists have changed" |
| `s:<session>` | Every tab of one device | Sign-out from another device |
| `g:<group>` | The members who are online | A new message |

## From an action to the browsers

The message itself does **not** travel by the socket. It is sent with a [server action](nextjs.md#in-hertz-a-server-action), which checks and saves it. socket.io only spreads the news. From `src/server/actions.ts`:

```ts
db.after(() => live.message(groupId, row, true));
```

And from `src/server/live.ts`:

```ts
/** A message is new, edited, deleted, or has other reactions. */
message: (groupId: string, row: MessageRow, isNew = false) => shared.hertzIo?.to(`g:${groupId}`).emit("message", row, isNew),
```

`db.after` waits for the **commit**. So nobody hears about a message that the database refused at the last moment.

How does the action find `io`? Both live in the same process, and `socket.js` leaves it on `globalThis`:

```js
globalThis.hertzIo = io;
```

## In Hertz: the browser

From `src/app/components/shell/HertzProvider.tsx`:

```ts
const connection = io();
…
connection.on("connect", reloadSoon);
connection.on("changed", reloadSoon);
```

- `io()` without an address means *this site*. Nothing to configure.
- `connect` also arrives **after a cut**. The browser then loads its lists again, because it may have missed events.
- `reloadSoon` waits 150 ms. Ten events in a row make one request, not ten.

## The three dots, from start to end

Typing is the only event that a browser sends:

```mermaid
sequenceDiagram
    participant A as Ada
    participant S as Server
    participant B as Bob
    A->>S: emit "typing", g
    S->>S: once a second at most
    S->>S: is this socket in the room g?
    S-->>B: "typing", g, Ada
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

- `socket.to(…)` tells the room **except** the sender. `io.to(…)` tells everybody in it.
- `volatile`: if the line of Bob is slow, the event is dropped. Old dots have no value.

## Try it yourself

A complete chat with rooms, in one file. Save it as `try-socket.mjs` in the folder of the project, then run `node try-socket.mjs`:

```js run
import { createServer } from "node:http";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";

const server = createServer();
const io = new Server(server);

// The server decides the room, from the name given at the connection.
const rooms = { ada: "lab", bob: "lab", carol: "family" };
io.use((socket, done) => {
  const { name } = socket.handshake.auth;
  if (!rooms[name]) return done(new Error("who are you?"));
  socket.data.name = name;
  done();
});
io.on("connection", (socket) => {
  socket.join(rooms[socket.data.name]);
  socket.on("say", (text) => io.to(rooms[socket.data.name]).emit("message", socket.data.name, text));
});

server.listen(4567, async () => {
  const people = ["ada", "bob", "carol", "eve"].map((name) => {
    const socket = connect("http://localhost:4567", { auth: { name } });
    socket.on("message", (from, text) => console.log(`${name} hears ${from}: ${text}`));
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

You will see that Ada and Bob hear the message, Carol does not, and Eve is refused.

## Traps

> [!WARNING]
> `io.to([]).emit(…)` with an **empty list** tells *everybody*. In `src/server/live.ts`, the function `some` protects against it.

- **An event can be lost** while a phone sleeps. An event says that something changed; the database holds the truth. This is why Hertz loads its lists again after each connection.
- **A session can end while the line is open.** Hertz closes it: `live.signOut` disconnects the sockets of that device.
- **Several servers** would each know only their own sockets. An adapter, with Redis for example, is then needed. Hertz runs in one process.
- **A proxy** has to let the upgrade pass. [Caddy](caddy.md) does it without any setting.

## See it live

Open the developer tools of the browser, **Network**, then **WS**, and reload the conversations. Click on the line `socket.io`, then **Messages**: each event appears, and the content of a message is only an encrypted envelope.

Related: [Architecture](../03-architecture.md#live-updates) · [Node.js](nodejs.md) · [Next.js](nextjs.md) · [Caddy](caddy.md)
