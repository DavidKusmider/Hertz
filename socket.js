const { createServer } = require("node:http");
const next = require("next");
const { Server } = require("socket.io");

// HTTPS is the job of the proxy in front (docker/proxy/Caddyfile).
const port = Number(process.env.PORT) || 3000;
// After a form, Next.js fetches the next page from itself, not through the proxy.
process.env.__NEXT_PRIVATE_ORIGIN ??= `http://127.0.0.1:${port}`;
const app = next({ dev: process.env.NODE_ENV !== "production" });
const handle = app.getRequestHandler();

// Same name as in src/utils/supabase/cookie.ts
const SITE = process.env.SITE_URL || `http://localhost:${port}`;
const COOKIE = `${SITE.startsWith("https:") ? "__Host-" : ""}hertz-session`;
const MAX_TABS = 20;

/** The access token kept in the session cookie, which can be cut in parts. */
function readToken(header = "") {
  const jar = {};
  for (const pair of header.split("; ")) {
    const at = pair.indexOf("=");
    if (pair.startsWith(COOKIE)) jar[pair.slice(0, at)] = decodeURIComponent(pair.slice(at + 1));
  }
  let value = jar[COOKIE] ?? "";
  for (let i = 0; !jar[COOKIE] && jar[`${COOKIE}.${i}`]; i++) value += jar[`${COOKIE}.${i}`];
  const json = value.startsWith("base64-") ? Buffer.from(value.slice(7), "base64url").toString() : value;
  return JSON.parse(json).access_token;
}

async function supabase(path, token, method = "GET") {
  const env = process.env;
  const answer = await fetch(`${env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL}${path}`, {
    method,
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" },
    ...(method === "POST" && { body: "{}" }),
    signal: AbortSignal.timeout(5000),
  });
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer.json();
}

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
      const token = readToken(socket.handshake.headers.cookie);
      const [user, groups, relations] = await Promise.all([
        supabase("/auth/v1/user", token),
        supabase("/rest/v1/rpc/my_conversations", token, "POST"),
        supabase("/rest/v1/user_relation?state_relation=eq.1&select=id_user,id_other_user", token),
      ]);
      if ((online.get(user.id) ?? 0) >= MAX_TABS) throw new Error("too many tabs");
      const session = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).session_id;
      socket.data = {
        id: user.id,
        rooms: [`u:${user.id}`, `s:${session}`, ...groups.map((group) => `g:${group.id}`)],
        friends: new Set(relations.flatMap((r) => [r.id_user, r.id_other_user]).filter((id) => id !== user.id).map((id) => `u:${id}`)),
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
    const tell = (isOnline, groups) => socket.to([...groups, ...friends]).emit("presence", id, isOnline);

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
