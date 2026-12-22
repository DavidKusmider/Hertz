// Local stand-in for github.com and api.pwnedpasswords.com, for tests only.
import { createHash } from "node:crypto";
import { createServer } from "node:http";

const people = { alice: 1001, bob: 1002, carol: 1003 };
const LEAKED = createHash("sha1").update("password123456").digest("hex").toUpperCase();
const send = (res, body, type = "application/json") => {
  res.writeHead(200, { "content-type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};

createServer((req, res) => {
  const url = new URL(req.url, "http://fake-github");
  const login = (req.headers.authorization ?? "").split(" ")[1]?.replace("token-", "");

  if (url.pathname.startsWith("/range/")) {
    return send(res, `0000000000000000000000000000000000A:0\r\n${LEAKED.startsWith(url.pathname.slice(7)) ? LEAKED.slice(5) : "0".repeat(35)}:42`, "text/plain");
  }
  if (url.pathname === "/login/oauth/authorize") {
    const back = (name) => {
      const target = new URL(url.searchParams.get("redirect_uri"));
      target.searchParams.set("code", `${name}.${url.searchParams.get("code_challenge")}`);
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
      const form = new URLSearchParams(body);
      const [name, challenge] = form.get("code").split(".");
      const proof = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
      if (challenge !== proof || form.get("client_secret") !== "test") return send(res, { error: "bad_verification_code" });
      send(res, { access_token: `token-${name}`, token_type: "bearer", scope: "user:email" });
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
