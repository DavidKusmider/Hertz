import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { asPerson } from "./src/server/core/db.ts";
import { sessionCookie } from "./src/server/core/cookies.ts";
import { readSession } from "./src/server/core/sessions.ts";

// HTTPS is the job of the proxy in front (docker/proxy/Caddyfile).
const port = Number(process.env.PORT) || 3000;
// After a form, Next.js fetches the next page from itself, not through the proxy.
process.env.__NEXT_PRIVATE_ORIGIN ??= `http://127.0.0.1:${port}`;
if (process.env.NODE_ENV === "production") {
  // The settings kept by the build: the tools that read next.config.mjs are not in the Docker image.
  process.env.__NEXT_PRIVATE_STANDALONE_CONFIG ??= JSON.stringify(JSON.parse(readFileSync(".next/required-server-files.json", "utf8")).config);
}
const app = next({ dev: process.env.NODE_ENV !== "production" });
const handle = app.getRequestHandler();

const SITE = process.env.SITE_URL || `http://localhost:${port}`;
const COOKIE = sessionCookie(SITE).name;
const MAX_TABS = 20;

const readCookies = (header = "") => header.split("; ").map((pair) => {
  const at = pair.indexOf("=");
  return { name: pair.slice(0, at), value: pair.slice(at + 1) };
}).filter(({ name }) => name.startsWith(COOKIE));

app.prepare().then(() => {
  const server = createServer((req, res) => handle(req, res));
  const io = new Server(server, {
    maxHttpBufferSize: 1000, // browsers only send "typing"
    allowRequest: (req, done) => done(null, req.headers.origin === undefined || req.headers.origin === new URL(SITE).origin),
  });
  const online = new Map(); // person -> number of open tabs
  // src/server/live.ts sends the updates: a browser cannot send one itself.
  globalThis.hertzIo = io;
  globalThis.hertzOnline = online;

  // Only signed-in people, and only in the rooms of their own conversations.
  io.use(async (socket, done) => {
    try {
      const account = await readSession(COOKIE, readCookies(socket.handshake.headers.cookie));
      if (account?.status !== "ok" || (online.get(account.id) ?? 0) >= MAX_TABS) throw new Error("refused");
      const { id, session } = account;
      const [groups, friends] = await asPerson(account, async (db) => [
        await db.rows("select id_group as id from user_group where id_user = $1", [id]),
        await db.rows("select case when id_user = $1 then id_other_user else id_user end as id from user_relation where state_relation = 1", [id]),
      ]);
      socket.data = {
        id,
        rooms: [`u:${id}`, `s:${session}`, ...groups.map((group) => `g:${group.id}`)],
        friends: new Set(friends.map((friend) => `u:${friend.id}`)),
      };
      done();
    } catch {
      done(new Error("session"));
    }
  });

  io.on("connection", (socket) => {
    const { id, rooms, friends } = socket.data;
    socket.join(rooms);
    const groupRooms = () => [...socket.rooms].filter((room) => room.startsWith("g:"));
    const tell = (isOnline, groups) => {
      const rooms = [...groups, ...friends];
      if (rooms.length) socket.to(rooms).emit("presence", id, isOnline); // an empty list would tell everybody
    };

    online.set(id, (online.get(id) ?? 0) + 1);
    if (online.get(id) === 1) tell(true, groupRooms());
    socket.on("disconnecting", () => {
      const left = online.get(id) - 1;
      if (left) return online.set(id, left);
      online.delete(id);
      tell(false, groupRooms());
    });

    let lastTyping = 0;
    socket.on("typing", (groupId) => {
      if (Date.now() - lastTyping < 1000) return;
      lastTyping = Date.now();
      if (socket.rooms.has(`g:${groupId}`)) socket.to(`g:${groupId}`).volatile.emit("typing", groupId, id);
    });
  });

  server.listen(port, () => console.log(`Hertz is running on port ${port}. Address of the site: ${SITE}`));
});
