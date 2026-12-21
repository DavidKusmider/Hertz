const { createServer: createHttp } = require("node:http");
const { createServer: createHttps } = require("node:https");
const fs = require("node:fs");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT) || 3000;
const app = next({ dev });
const handle = app.getRequestHandler();

// HTTPS is optional: it is used when both files exist, plain HTTP otherwise.
const keyPath = "./certificates/private-key.pem";
const certPath = "./certificates/certificate.pem";
const useHttps = fs.existsSync(keyPath) && fs.existsSync(certPath);

const isRoomId = (value) => typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);

app.prepare().then(() => {
  const listener = (req, res) => handle(req, res);
  const server = useHttps
    ? createHttps({ key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) }, listener)
    : createHttp(listener);

  const io = new Server(server);

  io.on("connection", (socket) => {
    // A browser tab shows one conversation at a time.
    socket.on("joinRoom", (room) => {
      if (!isRoomId(room)) return;
      for (const current of socket.rooms) {
        if (current !== socket.id && current !== room) socket.leave(current);
      }
      socket.join(room);
    });

    // The message is already encrypted and saved: only pass it on.
    socket.on("send_message", (room, message) => {
      if (isRoomId(room) && message && typeof message === "object") {
        socket.to(room).emit("receive_message", message);
      }
    });

    // No data here: every client reloads what it is allowed to see.
    socket.on("groups_changed", () => socket.broadcast.emit("groups_changed"));
  });

  server.listen(port, () => {
    console.log(`Hertz is running on ${useHttps ? "https" : "http"}://localhost:${port}`);
  });
});
