// Local stand-in for github.com, for tests only: OAuth pages and user API.
import { createServer } from "node:http";

const people = { alice: 1001, bob: 1002, carol: 1003 };
const send = (res, body, type = "application/json") => {
  res.writeHead(200, { "content-type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};

createServer((req, res) => {
  const url = new URL(req.url, "http://fake-github");
  const login = (req.headers.authorization ?? "").split(" ")[1]?.replace("token-", "");

  if (url.pathname === "/login/oauth/authorize") {
    const back = (name) => {
      const target = new URL(url.searchParams.get("redirect_uri"));
      target.searchParams.set("code", name);
      target.searchParams.set("state", url.searchParams.get("state"));
      return target.href.replaceAll("&", "&amp;");
    };
    const links = Object.keys(people).map((name) => `<p><a href="${back(name)}">${name}</a></p>`);
    return send(res, `<!doctype html><title>Fake GitHub</title><h1>Sign in as</h1>${links.join("")}`, "text/html");
  }
  if (url.pathname === "/login/oauth/access_token") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const code = new URLSearchParams(body).get("code");
      send(res, { access_token: `token-${code}`, token_type: "bearer", scope: "user:email" });
    });
    return;
  }
  if (url.pathname === "/api/v3/user" && people[login]) {
    return send(res, { id: people[login], login, name: login, email: `${login}@example.test`, avatar_url: "" });
  }
  if (url.pathname === "/api/v3/user/emails" && people[login]) {
    return send(res, [{ email: `${login}@example.test`, primary: true, verified: true }]);
  }
  res.writeHead(404).end();
}).listen(4000);
