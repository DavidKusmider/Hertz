// Browser test on the Docker stack, started by tests/run.sh.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { request } from "node:https";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { toBody } from "../src/utils/body.ts";

const SITE = "https://localhost:8443";
const MAIL = "http://localhost:8026";
const SHOTS = "test-results";
mkdirSync(SHOTS, { recursive: true });

const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();
const sql = (query) => docker("exec", "hertz-test-db-1", "psql", "-U", "postgres", "-d", "hertz", "-tAc", query);
const files = () => docker("exec", "hertz-test-app-1", "sh", "-c", "ls /data/files/shared");

// Mailpit has an address of its own: only the site needs the encrypted line.
const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP fake-github 127.0.0.1", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const problems = [];
let expected = 0; // refused answers that the tests can cause

async function blank(name, options = {}) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "en-GB", viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(`${name}: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`${name}: ${error.message}`));
  return page;
}

const words = {};
async function createKey(page, name) {
  await page.getByRole("heading", { name: "Write down these 12 words" }).waitFor();
  words[name] = (await page.getByTestId("phrase").locator("strong").allInnerTexts()).join(" ");
  await page.getByLabel("I have written them down").check();
  await page.getByRole("button", { name: "Create my key" }).click();
  await page.getByRole("heading", { name: "Chat" }).waitFor({ timeout: 20000 });
}
async function enterWords(page, phrase) {
  await page.getByLabel("Your 12 words").fill(phrase);
  await page.getByRole("button", { name: "Read my messages" }).click();
}
async function withGitHub(page, name) {
  await page.goto(`${SITE}/login`);
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await page.getByRole("link", { name }).click();
  await page.waitForURL(`${SITE}/conversations`);
}
async function withPassword(page, email, password) {
  await page.goto(`${SITE}/login`);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}
/** The link of the newest email to this address with these words in the subject. */
async function mailLink(to, subject) {
  for (let i = 0; i < 40; i++) {
    const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${to} subject:"${subject}"`)}`)).json();
    if (messages.length) {
      const { HTML } = await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json();
      return HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`no email "${subject}" for ${to}`);
}
/** What an authenticator app shows (RFC 6238). */
function totp(secret, later = 0) {
  const bits = [...secret].map((char) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(char).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const time = Buffer.alloc(8);
  time.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + later));
  const mac = createHmac("sha1", key).update(time).digest();
  return String((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1e6).padStart(6, "0");
}

const box = (page) => page.getByPlaceholder("Write a message");
async function send(page, text) {
  await box(page).fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}
const log = (page) => page.getByRole("log");
const row = (page, name) => page.locator("aside").getByRole("link", { name });
async function openRow(page, name) {
  await row(page, name).click();
  await box(page).waitFor();
}
async function act(page, text, action) {
  const message = log(page).locator(".group").filter({ hasText: text }).last();
  await message.hover();
  await message.getByRole("button", { name: "Message options" }).click();
  await message.getByRole("button", { name: action }).click();
}
async function ask(page, name) {
  await page.getByRole("button", { name: "Add a friend" }).click();
  await page.getByLabel("Search people").fill(name);
  await page.getByRole("radio", { name }).check();
  await page.getByRole("button", { name: "Send the request" }).click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
}

async function test(name, run) {
  const start = Date.now();
  try {
    await run();
    console.log(`ok    ${name} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  } catch (error) {
    console.log(`FAIL  ${name}\n${error.stack}`);
    for (const [i, page] of browser.contexts().flatMap((context) => context.pages()).entries()) await page.screenshot({ path: `${SHOTS}/failure-${i}.png` });
    console.log(problems.join("\n"));
    process.exit(1);
  }
}

let alice, bob, carol, direct;
const ALICE = { email: "alice@example.test", password: "a long enough one" };

await test("HTTPS: the certificate is signed by the local authority, and HTTP leads to it", async () => {
  docker("cp", "hertz-test-proxy-1:/data/caddy/pki/authorities/local/root.crt", `${SHOTS}/root.crt`);
  const code = execFileSync("curl", ["-s", "--noproxy", "*", "--cacert", `${SHOTS}/root.crt`, "-o", "/dev/null", "-w", "%{http_code}", SITE], { encoding: "utf8" });
  assert.equal(code, "200");
  const redirect = await fetch("http://localhost:8088/login", { redirect: "manual" });
  assert.match(redirect.headers.get("location"), /^https:\/\/localhost/);
});

await test("sign-up with an email address and a password", async () => {
  alice = await blank("alice");
  await alice.goto(SITE);
  await alice.getByRole("link", { name: "Create an account" }).first().click();
  await alice.getByLabel("Your name").fill("alice");
  await alice.getByLabel("Email address").fill(ALICE.email);
  await alice.getByLabel("Password").fill(ALICE.password);
  await alice.getByRole("button", { name: "Create my account" }).click();
  await alice.getByText("Check your inbox.").waitFor();

  await withPassword(alice, ALICE.email, ALICE.password);
  await alice.getByText("Confirm your email address first.").waitFor();
  await alice.goto(await mailLink(ALICE.email, "Confirm your email address"));
  await createKey(alice, "alice");
  assert.match(sql("select password_hash from auth.account where email='alice@example.test'"), /^\$argon2id\$v=19\$m=65536,t=3,p=4\$/);
  assert.equal(sql("select count(*) from auth.mail_link"), "0", "the link works once");
});

await test("the same name or a wrong password is refused", async () => {
  const page = await blank("stranger");
  await page.goto(`${SITE}/signup`);
  await page.getByLabel("Your name").fill("ALICE");
  await page.getByLabel("Email address").fill("other@example.test");
  await page.getByLabel("Password").fill("a long enough one");
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByText("This name is already taken.").waitFor();
  assert.equal(await page.getByLabel("Email address").inputValue(), "other@example.test");
  await withPassword(page, ALICE.email, "not the password");
  await page.getByText("The email address or the password is not correct.").waitFor();
  await page.context().close();
});

await test("sign-in with GitHub, and buttons for Google, LinkedIn and Facebook", async () => {
  await alice.goto(`${SITE}/friends`);
  await alice.getByRole("heading", { name: "Friends", exact: true }).waitFor();
  [bob, carol] = await Promise.all(["bob", "carol"].map(async (name) => {
    const page = await blank(name);
    await withGitHub(page, name);
    await createKey(page, name);
    return page;
  }));
  // Alice sees the new accounts without loading the page again.
  for (const name of ["bob", "carol"]) await alice.getByRole("button", { name: `Send a request to ${name}` }).waitFor();
  const page = await blank("stranger");
  await page.goto(`${SITE}/login`);
  for (const name of ["Google", "LinkedIn", "Facebook"]) await page.getByRole("button", { name: `Continue with ${name}` }).waitFor();
  await page.context().close();
});

await test("a forged answer of GitHub opens nothing", async () => {
  const page = await blank("stranger");
  await page.goto(`${SITE}/auth/v1/callback?code=alice.x&state=forged`);
  await page.getByRole("heading", { name: "The sign-in did not work" }).waitFor();
  await page.goto(`${SITE}/conversations`);
  await page.waitForURL(`${SITE}/login`);
  await page.context().close();
});

await test("a demo account accepts at once, and can be written to", async () => {
  await alice.goto(`${SITE}/friends`);
  await ask(alice, "Nova");
  await alice.getByText("You are now friends.").waitFor();
  await alice.getByRole("button", { name: "Write to Nova" }).click();
  await send(alice, "Hello Nova");
  await log(alice).getByText("Hello Nova").waitFor();

  const [, email, password, phrase] = process.env.HERTZ_DEMO.match(/Nova\s+email\s+(\S+)\s+password\s+(\S+)\s+12 words\s+(.+)/);
  const nova = await blank("nova");
  await withPassword(nova, email, password);
  await nova.waitForURL(`${SITE}/conversations`);
  await enterWords(nova, phrase);
  await openRow(nova, "alice");
  await log(nova).getByText("Hello Nova").waitFor();
  await nova.context().close();
});

await test("friend request, notification, accept and refuse", async () => {
  await alice.goto(`${SITE}/friends`);
  await ask(alice, "bob");
  await ask(alice, "carol");
  await bob.getByRole("link", { name: "Notifications 1 new" }).click();
  await bob.getByText("alice wants to be your friend.").click();
  await bob.getByRole("button", { name: "Accept alice" }).click();
  await alice.getByRole("button", { name: "Remove bob" }).waitFor();
  await alice.getByRole("link", { name: "Notifications" }).click();
  await alice.getByText("bob is now your friend.").waitFor();
  await carol.goto(`${SITE}/friends`);
  await carol.getByRole("button", { name: "Refuse alice" }).click();
  await alice.getByRole("link", { name: "Friends" }).click();
  await alice.getByRole("button", { name: "Cancel the request to carol" }).waitFor({ state: "detached" });
  await ask(carol, "alice");
  await alice.getByRole("button", { name: "Accept carol" }).click();
  await alice.getByRole("button", { name: "Remove carol" }).waitFor();
  await alice.screenshot({ path: `${SHOTS}/friends.png` });
  const search = alice.getByLabel("Search friends and people");
  await search.fill("BÖB");
  await alice.getByRole("button", { name: "Remove carol" }).waitFor({ state: "detached" });
  await alice.getByRole("button", { name: "Remove bob" }).waitFor();
  await search.fill("nobody like this");
  await alice.getByText("Nobody is called “nobody like this”.").waitFor();
  await search.fill("");
});

await test("a direct chat: live messages, unread badge, typing and online", async () => {
  await alice.getByRole("button", { name: "Write to bob" }).click();
  await box(alice).waitFor();
  direct = alice.url();
  await alice.locator("header").getByText("Online", { exact: true }).waitFor();
  await bob.goto(`${SITE}/conversations`);
  await send(alice, "Hello Bob, ça va ? 👋");
  await row(bob, /alice.*Hello Bob, ça va \? 👋.*1 new/).waitFor();
  await bob.getByRole("link", { name: "Chat 1 new" }).waitFor();
  await openRow(bob, "alice");
  await log(bob).getByText("Hello Bob, ça va ? 👋").waitFor();
  await bob.getByRole("link", { name: "Chat", exact: true }).waitFor(); // the badge is gone
  await box(bob).pressSequentially("Hi");
  await alice.getByText("bob is typing…").waitFor();
  await log(alice).locator(".typing-dots").waitFor();
  await send(bob, "Hi Alice!");
  await log(alice).getByText("Hi Alice!").waitFor();
  assert.equal(await log(alice).getByText("Hello Bob").count(), 1);
});

await test("long text, Shift + Enter, and HTML stays text", async () => {
  const long = `${"long ".repeat(500)}end`;
  await send(alice, long);
  await log(bob).getByText(long).waitFor();
  await box(alice).fill("<b>one</b>");
  await box(alice).press("Shift+Enter");
  await box(alice).pressSequentially("two");
  await box(alice).press("Enter");
  await log(bob).getByText("<b>one</b>").waitFor();
  assert.equal(await box(alice).inputValue(), "");
});

await test("reply, react, edit and delete", async () => {
  await act(bob, "Hello Bob", "Reply");
  await send(bob, "Very well");
  await log(alice).locator(".group").filter({ hasText: "Very well" }).getByText("Hello Bob").waitFor();
  await act(alice, "Hi Alice!", "React with 🎉");
  await log(bob).getByRole("button", { name: "🎉 1 alice" }).waitFor();
  await log(alice).getByRole("button", { name: "🎉 1 You" }).click();
  await log(bob).getByRole("button", { name: "🎉 1 alice" }).waitFor({ state: "detached" });
  await act(bob, "Very well", "Edit");
  await bob.getByText("Edit message").waitFor();
  await bob.waitForFunction(() => document.querySelector("textarea").value === "Very well");
  await send(bob, "Very good");
  await log(alice).getByText("Very good").waitFor();
  await log(alice).getByText("Edited").waitFor();
  await act(bob, "Very good", "Delete");
  await log(alice).getByText("Message deleted").waitFor();
  assert.equal(await log(alice).getByText("Very good").count(), 0);
});

await test("an encrypted image and file, removed with their message", async () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  await alice.locator('form input[type="file"]').setInputFiles({ name: "dot.png", mimeType: "image/png", buffer: png });
  await send(alice, "A picture");
  await log(bob).getByRole("img", { name: "dot.png" }).waitFor();
  await alice.locator('form input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("secret notes") });
  await alice.getByRole("button", { name: "Send", exact: true }).click();
  const [download] = await Promise.all([bob.waitForEvent("download"), log(bob).getByRole("button", { name: /notes\.txt/ }).click()]);
  assert.equal(readFileSync(await download.path(), "utf8"), "secret notes");
  for (const id of sql("select id from attachment").split("\n")) assert.ok(files().includes(id));
  assert.equal(docker("exec", "hertz-test-app-1", "sh", "-c", "grep -rl 'secret notes' /data/files | wc -l"), "0");

  // Only members can fetch it, even encrypted.
  const id = sql("select id from attachment order by created_at limit 1");
  assert.equal(await bob.evaluate((file) => fetch(`/api/files/${file}`).then((answer) => answer.status), id), 200);
  expected++;
  assert.equal(await carol.evaluate((file) => fetch(`/api/files/${file}`).then((answer) => answer.status), id), 404);
  await act(alice, "A picture", "Delete");
  await log(bob).getByRole("img", { name: "dot.png" }).waitFor({ state: "detached" });
  assert.equal(sql("select count(*) from attachment"), "1");
});

await test("the database only holds encrypted text", () => {
  assert.equal(sql("select count(*) from message where content is not null and content not like '{\"v\":3,%'"), "0");
  assert.equal(sql("select count(*) from message where content ~* 'hello|notes|picture'"), "0");
  assert.equal(sql("select count(*) from user_backup where backup ~ 'publicKey|pkcs'"), "0");
});

await test("search in the browser, without accents, and jump to the message", async () => {
  await alice.getByLabel("Search your messages").fill("CA VA");
  await alice.locator("aside").getByRole("link", { name: /Hello Bob, ça va/ }).click();
  await alice.waitForURL(/\?m=\d+$/);
  await alice.locator(".ring-2").getByText("Hello Bob").waitFor();
  await alice.getByLabel("Search your messages").fill("nothing like this");
  await alice.getByText("Nothing found for").waitFor();
  await alice.getByLabel("Search your messages").fill("");
});

await test("a group: create, add, new members start from now, remove", async () => {
  await alice.getByRole("button", { name: "New conversation" }).click();
  await alice.getByRole("checkbox", { name: "bob" }).check();
  await alice.getByLabel("Group name").fill("Team");
  await alice.getByRole("button", { name: "Create group" }).click();
  await alice.getByRole("heading", { name: "Team" }).waitFor();
  await send(alice, "Before Carol");
  await openRow(bob, "Team");
  await log(bob).getByText("Before Carol").waitFor();
  await alice.getByRole("button", { name: "Conversation options" }).click();
  await alice.getByRole("button", { name: "Add a member" }).click();
  await alice.getByRole("radio", { name: "carol" }).check();
  await alice.getByRole("button", { name: "Add to the group" }).click();
  await alice.getByText("3 members").waitFor();
  await carol.goto(`${SITE}/conversations`);
  await openRow(carol, "Team");
  await log(carol).getByText("This message was not encrypted for the key of this device.").waitFor();
  await send(alice, "Welcome Carol");
  await log(carol).getByText("Welcome Carol").waitFor();
  await carol.getByRole("link", { name: "Notifications 2 new" }).click();
  await carol.getByText("alice added you to “Team”.").waitFor();
});

/** Runs a query as this person, past the site: only the rules of the database are left. */
const sqlAs = (name, query) => {
  const id = sql(`select id from users where user_pseudo = '${name}'`);
  try {
    const session = sql(`select id from auth.session where id_account = '${id}' limit 1`);
    return sql(`begin; set local role hertz_user; set local hertz.account = '${id}'; set local hertz.session = '${session}'; ${query}; commit`);
  } catch (error) {
    return `refused: ${error.stderr}`;
  }
};
const idOf = (name) => sql(`select id from users where user_pseudo = '${name}'`);
const members = () => sql("select count(*) from user_group m join \"group\" g on g.id = m.id_group where group_name = 'Team'");

await test("co-admins: named by the owner, limited by the database", async () => {
  const gid = sql("select id from \"group\" where group_name = 'Team'");
  // A simple member can neither promote themselves nor remove or add anybody.
  assert.match(sqlAs("bob", `select set_admin('${gid}', '${idOf("bob")}', true)`), /refused/);
  assert.match(sqlAs("bob", "update user_group set is_admin = true"), /refused/);
  assert.match(sqlAs("bob", `select add_member('${gid}', '${idOf("Nova")}')`), /refused/);
  sqlAs("bob", `delete from user_group where id_group = '${gid}' and id_user = '${idOf("carol")}'`);
  assert.equal(members(), "3");

  await alice.getByRole("button", { name: "Conversation options" }).click();
  await alice.getByRole("button", { name: "Make co-admin: bob" }).click();
  await alice.getByRole("button", { name: "Take back the role of bob" }).waitFor();
  await alice.screenshot({ path: `${SHOTS}/co-admin.png` });
  // A co-admin cannot name others, nor remove the owner or delete the group.
  assert.match(sqlAs("bob", `select set_admin('${gid}', '${idOf("carol")}', true)`), /refused/);
  sqlAs("bob", `delete from user_group where id_group = '${gid}' and id_user = '${idOf("alice")}'`);
  sqlAs("bob", `delete from "group" where id = '${gid}'`);
  assert.equal(members(), "3");

  await bob.getByRole("button", { name: "Conversation options" }).click();
  assert.equal(await bob.getByRole("button", { name: "Remove alice" }).count(), 0);
  assert.equal(await bob.getByRole("button", { name: /Make co-admin/ }).count(), 0);
  await bob.getByRole("button", { name: "Add a member" }).waitFor();
  await bob.getByRole("button", { name: "Remove carol" }).click();
  await bob.getByRole("button", { name: "Remove carol" }).waitFor({ state: "detached" });
  await bob.keyboard.press("Escape");
  await alice.getByRole("button", { name: "Take back the role of bob" }).click();
  await alice.getByRole("button", { name: "Make co-admin: bob" }).waitFor();
  await alice.keyboard.press("Escape");
  await alice.getByRole("dialog").waitFor({ state: "detached" });
  await alice.getByRole("button", { name: "Conversation options" }).click();
  await alice.getByRole("button", { name: "Make co-admin: bob" }).click();
  await alice.getByRole("button", { name: "Take back the role of bob" }).waitFor();
  await alice.keyboard.press("Escape");
  await alice.getByRole("dialog").waitFor({ state: "detached" });
  await carol.goto(alice.url());
  await carol.waitForURL(`${SITE}/conversations`);
});

await test("notifications: filters, read, remove, and alerts without the text", async () => {
  await bob.getByRole("link", { name: /^Notifications/ }).click();
  await bob.getByText("alice made you a co-admin of “Team”.").waitFor();
  await bob.getByRole("button", { name: /^Groups/ }).click();
  await bob.getByText("alice added you to “Team”.").waitFor();
  await bob.getByRole("button", { name: /^All/ }).click();
  await bob.screenshot({ path: `${SHOTS}/notifications.png` });
  await bob.getByRole("button", { name: "Mark all as read" }).click();
  await bob.getByRole("link", { name: "Notifications", exact: true }).waitFor();
  await bob.getByRole("button", { name: "Move to the history" }).first().click();
  await bob.getByText("alice made you a co-admin").waitFor({ state: "detached" });
  await bob.getByRole("button", { name: "Move the read ones to the history" }).click();
  await bob.getByText("You have no notifications.").waitFor();

  // They are not lost: the history keeps them, and puts them back.
  await bob.getByRole("button", { name: "History" }).click();
  await bob.getByText("alice made you a co-admin of “Team”.").waitFor();
  await bob.getByLabel("Search the history").fill("ADDED");
  await bob.getByText("alice made you a co-admin").waitFor({ state: "detached" });
  await bob.getByText("alice added you to “Team”.").waitFor();
  await bob.getByLabel("Search the history").fill("");
  await bob.screenshot({ path: `${SHOTS}/history.png` });
  await bob.getByRole("button", { name: "Put back in the recent ones" }).first().click();
  await bob.getByText("alice made you a co-admin").waitFor({ state: "detached" });
  await bob.getByRole("button", { name: "Recent", exact: true }).click();
  await bob.getByText("alice made you a co-admin of “Team”.").waitFor();
  await bob.getByRole("button", { name: "Move to the history" }).first().click();
  // Read more than 7 days ago: moved without asking. After a year: deleted.
  sql(`insert into notification (id_user, id_actor, kind, read_at, detail) select '${idOf("bob")}', '${idOf("carol")}', 'group_deleted', now() - interval '8 days', 'Old ' || n from generate_series(1, 40) n`);
  sql(`insert into notification (id_user, id_actor, kind, archived_at, detail) values ('${idOf("bob")}', '${idOf("carol")}', 'group_deleted', now() - interval '366 days', 'Too old')`);
  await bob.reload();
  await bob.getByText("You have no notifications.").waitFor();
  await bob.getByRole("button", { name: "History" }).click();
  await bob.getByText("carol deleted the group “Old 40”.").waitFor();
  assert.equal(await bob.locator("main").getByRole("listitem").count(), 30);
  await bob.getByRole("button", { name: "Show older ones" }).click();
  await bob.getByText("alice made you a co-admin of “Team”.").waitFor();
  assert.equal(await bob.getByText("Too old").count(), 0);
  await bob.getByRole("button", { name: "Delete the history" }).click();
  await bob.getByRole("button", { name: "Delete for good" }).last().scrollIntoViewIfNeeded();
  await bob.getByRole("alert").getByRole("button", { name: "Delete for good" }).click();
  await bob.getByText("Your history is empty.").waitFor();
  assert.equal(sql(`select count(*) from notification where id_user = '${idOf("bob")}'`), "0");

  await bob.context().grantPermissions(["notifications"], { origin: SITE });
  await bob.reload();
  await bob.getByRole("switch", { name: "Alerts on this device" }).click();
  await bob.locator('[role="switch"][aria-checked="true"]').waitFor();
  await bob.evaluate(() => {
    // The headless browser always answers "denied", even when it is allowed.
    window.shown = [];
    window.Notification = class { constructor(title, { body }) { window.shown.push(body); } static permission = "granted"; };
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
  });
  await send(alice, "Not in the alert");
  await bob.waitForFunction(() => window.shown.length > 0);
  assert.deepEqual(await bob.evaluate(() => window.shown), ["New message from alice"]);
  await bob.goto(`${SITE}/conversations`);
  await openRow(bob, "Team");
});

await test("from the messages to the docs and back, on a computer and on a phone", async () => {
  const phone = { width: 390, height: 844 };
  for (const size of [{ width: 1280, height: 800 }, phone]) {
    await alice.setViewportSize(size);
    await alice.goto(`${SITE}/conversations`);
    await alice.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Security docs" }).click();
    await alice.getByRole("heading", { name: "How Hertz keeps a secret" }).waitFor();
    const pages = alice.getByRole("navigation", { name: "Pages of the documentation" });
    for (const [link, title] of [["Asymmetric encryption", "Two keys instead of one"], ["HTTPS", "What the padlock of the browser means"], ["Signal and WhatsApp", "How Signal and WhatsApp do it"], ["Hertz in depth", "Inside the encryption"], ["Private keys", "The life of a private key"], ["Protocol and libraries", "The protocol, without curtains"]]) {
      await pages.getByRole("link", { name: link }).click();
      await alice.getByRole("heading", { name: title, level: 1 }).waitFor();
    }
    await alice.mouse.wheel(0, 3000); // the way back stays on the screen
    await pages.getByRole("link", { name: "Back to your messages" }).click();
    await alice.waitForURL(`${SITE}/conversations`);
  }
  await alice.setViewportSize({ width: 1280, height: 800 });
  await openRow(alice, "Team");
  const page = await blank("reader");
  await page.goto(`${SITE}/security/keys`);
  assert.equal(await page.getByRole("link", { name: "Back to your messages" }).count(), 0, "nobody is signed in");
  for (let step = 2; step <= 6; step++) await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("heading", { name: "6/6 The end" }).waitFor();
  await page.getByRole("button", { name: "Make a private key" }).click();
  await page.getByRole("button", { name: "Look at it" }).click();
  await page.getByTestId("key-answer").getByText('"extractable": false').waitFor();
  await page.getByRole("button", { name: "Copy it out" }).click();
  await page.getByTestId("key-answer").getByText("InvalidAccessError").waitFor();
  await page.getByRole("button", { name: "Use it" }).click();
  await page.getByText("Only the key opens me").waitFor();
  await page.context().close();
});

await test("the security page encrypts for real, and refuses to be cheated", async () => {
  const page = await blank("reader");
  await page.goto(`${SITE}/security`);
  for (let step = 2; step <= 6; step++) {
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByRole("heading", { name: `${step}/6` }).waitFor();
  }
  await page.getByRole("button", { name: "Make the keys of Ada, Bob and Eve" }).click();
  await page.getByLabel("Ada’s message").fill("Tea at five");
  await page.getByTestId("envelope").getByRole("button", { name: /The key, for Bob/ }).click();
  await page.setViewportSize({ width: 320, height: 800 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "the envelope is too wide");
  const answer = page.getByTestId("attempt");
  await page.getByRole("button", { name: "Open it as Bob" }).click();
  await answer.getByText("It opens: “Tea at five”").waitFor();
  await answer.getByText("The signature is Ada’s.").waitFor();
  for (const name of ["Open it as Eve", "Change one character", "Move it to another conversation", "Say that Eve wrote it"]) {
    await page.getByRole("button", { name: "Open it as Bob" }).click();
    await answer.getByText("It opens").waitFor();
    await page.getByRole("button", { name }).click();
    await answer.getByText("It does not open.").waitFor();
  }
  await page.getByLabel("Change one letter").fill("Bob’s public kez");
  const count = Number((await page.getByText(/of 256 bits changed/).innerText()).match(/^\d+/)[0]);
  assert.ok(count > 80 && count < 176, `${count} bits`);
  await page.getByRole("button", { name: "Somebody has your password" }).click();
  await page.getByText("they need your 12 words").waitFor();
  await page.context().close();
});

const voices = (page) => log(page).locator(".voice");
await test("voice messages: record, listen, send, play, and nothing in clear on the server", async () => {
  // Without a microphone, the app says so.
  await bob.evaluate(() => {
    window.realMic = navigator.mediaDevices.getUserMedia;
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("", "NotAllowedError"); };
  });
  await bob.getByRole("button", { name: "Record a voice message" }).click();
  await bob.getByText("Your browser blocks the microphone").waitFor();
  await box(bob).waitFor();
  await bob.evaluate(() => { navigator.mediaDevices.getUserMedia = window.realMic; });

  await openRow(alice, "Team");
  await alice.getByRole("button", { name: "Record a voice message" }).click();
  await alice.getByRole("timer").getByText("0:02").waitFor();
  await alice.screenshot({ path: `${SHOTS}/recording.png` });
  await alice.getByRole("button", { name: "Delete the recording" }).click();
  await box(alice).waitFor();
  assert.equal(await voices(alice).count(), 0);

  await alice.getByRole("button", { name: "Record a voice message" }).click();
  await alice.getByRole("timer").getByText("0:02").waitFor();
  await alice.getByRole("button", { name: "Stop and listen" }).click();
  await alice.getByRole("button", { name: "Play the voice message" }).click();
  await alice.getByRole("button", { name: "Pause" }).waitFor();
  await alice.getByRole("button", { name: "Send the voice message" }).click();
  await voices(alice).waitFor();
  await row(bob, /Team.*Voice message/).waitFor();
  assert.ok(await voices(bob).locator(".voice-bars i").count() > 10);
  await voices(bob).getByRole("button", { name: "Speed: 1×" }).click();
  await voices(bob).getByRole("button", { name: "Play the voice message" }).click();
  await bob.waitForFunction(() => Number(document.querySelector('[role="log"] .voice input').value) > 0.5);
  await voices(bob).getByRole("button", { name: "Play the voice message" }).waitFor(); // it ends
  await voices(bob).getByRole("slider").fill("1");
  await voices(bob).getByText("0:01").waitFor();
  await voices(bob).getByRole("button", { name: "Play the voice message" }).click(); // again, from there
  await voices(bob).getByRole("button", { name: "Pause" }).click();
  await voices(bob).getByRole("button", { name: "Play the voice message" }).waitFor();
  assert.equal(docker("exec", "hertz-test-app-1", "sh", "-c", "grep -rlaE 'ftypisom|OpusHead|matroska' /data/files | wc -l"), "0");
  // With the quotes: four letters alone can appear by chance in encrypted text.
  assert.equal(sql("select count(*) from message where content ~ '\"voice\"|\"peaks\"|audio/webm'"), "0");
});

await test("forward a text and a voice message, encrypted again for the others", async () => {
  await act(alice, "Welcome Carol", "Forward");
  await alice.getByRole("checkbox", { name: "bob" }).check();
  await alice.getByRole("checkbox", { name: "carol" }).check(); // a friend without a conversation yet
  await alice.screenshot({ path: `${SHOTS}/forward.png` });
  await alice.getByRole("button", { name: "Forward", exact: true }).last().click();
  await alice.getByText("Message forwarded.").waitFor();
  await alice.getByRole("dialog").waitFor({ state: "detached" });
  await openRow(carol, "alice");
  await log(carol).locator(".group").filter({ hasText: "Welcome Carol" }).getByText("Forwarded").waitFor();

  const message = log(alice).locator(".group").filter({ has: alice.locator(".voice") });
  await message.hover();
  await message.getByRole("button", { name: "Message options" }).click();
  assert.equal(await message.getByRole("button", { name: "Edit" }).count(), 0);
  await message.getByRole("button", { name: "Forward" }).click();
  await alice.getByLabel("Search conversations").last().fill("CAR");
  await alice.getByRole("checkbox", { name: "carol" }).check();
  await alice.getByRole("button", { name: "Forward", exact: true }).last().click();
  await voices(carol).getByRole("button", { name: "Play the voice message" }).click();
  await voices(carol).getByRole("button", { name: "Pause" }).waitFor();
  await alice.getByRole("dialog").waitFor({ state: "detached" });
});

await test("a reply and a reaction are notified, with the words decrypted on the device", async () => {
  await send(bob, "Lunch at noon?");
  await log(alice).getByText("Lunch at noon?").waitFor();
  await bob.getByRole("link", { name: "Friends" }).click();
  await act(alice, "Lunch at noon?", "React with 🎉");
  await bob.getByRole("button", { name: "alice reacted to your message." }).waitFor(); // in the page
  await act(alice, "Lunch at noon?", "Reply");
  await send(alice, "With pleasure");
  await bob.getByRole("button", { name: "alice replied to your message." }).waitFor();
  assert.equal(sql("select count(*) from notification where kind in ('reply', 'reaction') and detail ~* 'lunch|🎉|pleasure'"), "0");
  await bob.getByRole("link", { name: "Notifications 2 new" }).click();
  const list = bob.locator("main");
  await list.getByText("“With pleasure”").waitFor();
  await list.getByText("🎉").waitFor();
  await bob.screenshot({ path: `${SHOTS}/interactions.png` });
  await list.getByText("alice reacted to your message.").click();
  await bob.waitForURL(/\?m=\d+$/);
  await bob.locator(".ring-2").getByText("Lunch at noon?").waitFor();
  await bob.getByRole("link", { name: "Notifications", exact: true }).waitFor(); // seen in the conversation
});

await test("a group has its own name, description, emoji, colour and picture", async () => {
  const gid = sql("select id from \"group\" where group_name = 'Team'");
  const change = `select customize_group('${gid}', 'Hacked', '', '', null)`;
  assert.match(sqlAs("carol", change), /refused/);
  await alice.getByRole("button", { name: "Conversation options" }).click();
  await alice.getByRole("button", { name: "Customise the group" }).click();
  await alice.getByLabel("Description").fill("Lunch every Friday");
  await alice.getByRole("button", { name: "🎧" }).click();
  await alice.getByRole("button", { name: "Colour 3" }).click();
  await alice.screenshot({ path: `${SHOTS}/customise.png` });
  await alice.getByRole("button", { name: "Save", exact: true }).click();
  await alice.getByRole("dialog").waitFor({ state: "detached" });
  await row(bob, "Team").getByText("🎧").waitFor();
  await bob.getByRole("button", { name: "Conversation options" }).click(); // bob is a co-admin
  await bob.getByText("Lunch every Friday").waitFor();
  await bob.getByRole("button", { name: "Customise the group" }).click();
  await bob.getByLabel("Picture of the group").setInputFiles(`${SHOTS}/customise.png`);
  await alice.waitForFunction(() => document.querySelector('header img[src*="/api/groups/"]')?.naturalWidth === 256);
  await bob.keyboard.press("Escape");
  await bob.getByRole("dialog").waitFor({ state: "detached" });
  const status = (page, method) => page.evaluate(([id, how]) => fetch(`/api/groups/${id}`, { method: how }).then((answer) => answer.status), [gid, method]);
  assert.equal(await status(bob, "GET"), 200);
  expected += 2;
  assert.ok(await status(carol, "GET") >= 403);
  assert.ok(await status(carol, "DELETE") >= 403);
  // A simple member may look, not touch.
  sql(`update user_group set is_admin = false where id_group = '${gid}'`);
  assert.match(sqlAs("bob", change), /refused/);
  assert.match(sqlAs("bob", `select set_group_picture('${gid}', false)`), /refused/);
  sql(`update user_group set is_admin = true where id_group = '${gid}' and id_user = '${idOf("bob")}'`);
});

await test("people who are not friends can join a group, not a direct chat, and hear about a removal", async () => {
  await bob.reload();
  await bob.getByRole("button", { name: "Conversation options" }).click();
  await bob.getByRole("button", { name: "Add a member" }).click();
  await bob.getByRole("dialog").getByRole("listitem").filter({ hasText: "carol" }).getByText("Not a friend").waitFor();
  await bob.getByRole("radio", { name: "carol" }).check();
  await bob.getByRole("button", { name: "Add to the group" }).click();
  await carol.getByRole("button", { name: "bob added you to “Team”." }).waitFor();
  assert.match(sqlAs("bob", `select open_direct('${idOf("carol")}')`), /refused/);
  await bob.reload();
  await bob.getByRole("button", { name: "Conversation options" }).click();
  await bob.getByRole("button", { name: "Remove carol" }).click();
  await carol.getByRole("link", { name: /^Notifications/ }).click();
  await carol.getByText("bob removed you from “Team”.").nth(1).waitFor(); // the second time
  await bob.keyboard.press("Escape");
  await bob.getByRole("dialog").waitFor({ state: "detached" });

  await bob.getByRole("button", { name: "New conversation" }).click();
  await bob.getByRole("checkbox", { name: "carol" }).check();
  await bob.getByText("A group needs a name.").waitFor();
  assert.ok(await bob.getByRole("button", { name: "Create group" }).isDisabled());
  await bob.keyboard.press("Escape");
});

await test("a message made to break the page does not", async () => {
  assert.equal(toBody("not json"), null);
  assert.equal(toBody('{"text":{"a":1}}'), null);
  assert.deepEqual(toBody('{"text":"a","reply":"x","file":{"id":1},"forwarded":"yes","html":"<b>"}'), { text: "a" });
  assert.equal(toBody('{"text":"","file":{"id":"1","key":"k","iv":"i","type":"audio/webm","name":"v","size":1,"voice":{"seconds":1,"peaks":["<"]}}}').file.voice, undefined);
  const gid = sql("select id from \"group\" where group_name = 'Team'");
  for (const content of ['{"v":3', '{"v":3,"keys":null}', '{"v":3,"iv":1,"data":[],"keys":{},"sig":{}}']) {
    sql(`insert into message (id_group, id_user, content) values ('${gid}', '${idOf("bob")}', '${content}')`);
  }
  await alice.reload();
  await log(alice).getByText("With pleasure").waitFor();
  sql("delete from message where content in ('{\"v\":3', '{\"v\":3,\"keys\":null}') or content like '{\"v\":3,\"iv\":1,%'");
  await alice.reload();
});

await test("the gates: headers, origin, form token, private files and cookies", async () => {
  // The path is sent as it is written: fetch() would correct "%2e".
  const ask = (path, { method = "GET", headers = {}, body } = {}) => new Promise((resolve, reject) => {
    const form = body && { "content-type": "application/x-www-form-urlencoded", "content-length": body.length };
    request({ host: "localhost", port: 8443, path, method, ca: readFileSync(`${SHOTS}/root.crt`), headers: { ...form, ...headers } }, (answer) => {
      answer.resume();
      resolve({ status: answer.statusCode, headers: new Headers(Object.entries(answer.headers).map(([name, value]) => [name, String(value)])) });
    }).on("error", reject).end(body);
  });
  const [first, second] = [await ask("/login"), await ask("/login")];
  const rules = first.headers.get("content-security-policy");
  assert.match(rules, /script-src 'self' 'nonce-[^']+' 'strict-dynamic';/);
  assert.notEqual(rules, second.headers.get("content-security-policy"));
  assert.match(rules, /frame-ancestors 'none'/);
  assert.equal(first.headers.get("x-content-type-options"), "nosniff");
  assert.match(first.headers.get("permissions-policy"), /microphone=\(self\)/);
  assert.equal(first.headers.get("x-powered-by"), null);
  assert.equal(first.headers.get("strict-transport-security"), null, "localhost must stay usable over HTTP");
  for (const path of ["/.env", "/.git/config", "/database/migrations/20261221000000_init.sql", "/docs/README.md", "/package.json", "/docker-compose.yml", "/vendor/x", "/src/types.ts", "/%2eenv", "/.ENV"]) {
    assert.equal((await ask(path)).status, 404, path);
  }

  // Forms: from our own pages only.
  assert.equal((await ask("/auth/logout", { method: "POST" })).status, 403);
  assert.equal((await ask("/auth/logout", { method: "POST", headers: { origin: "https://evil.example" } })).status, 403);
  assert.ok((await ask("/auth/logout", { method: "POST", body: "token=wrong", headers: { origin: SITE } })).headers.get("location").endsWith("/error"));
  const cookies = await alice.context().cookies();
  const session = cookies.filter(({ name }) => name.startsWith("__Host-"));
  assert.ok(session.length >= 2, cookies.map(({ name }) => name).join());
  for (const one of session) assert.deepEqual([one.httpOnly, one.secure, one.sameSite, one.path], [true, true, "Lax", "/"], one.name);
  assert.match((await ask("/login", { headers: { cookie: "__Host-hertz-session.0=old" } })).headers.get("set-cookie"), /__Host-hertz-session\.0=;/);
  // Without the token, a sign-out from elsewhere changes nothing.
  await alice.evaluate(() => fetch("/auth/logout", { method: "POST", body: new URLSearchParams({ token: "wrong" }), redirect: "manual" }));
  await alice.reload();
  await alice.getByRole("heading", { name: "Chat" }).waitFor();

  // A field to correct is named, and selected.
  const page = await blank("stranger");
  await page.goto(`${SITE}/signup`);
  await page.getByLabel("Your name").fill("Somebody");
  await page.getByLabel("Email address").fill("somebody@example.test");
  await page.getByLabel("Password").fill("aaaaaaaaaaaa");
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByText("This password is too easy to guess.").waitFor();
  await page.getByLabel("Password").fill("password123456"); // known by the stand-in for haveibeenpwned.com
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByText("This password was found in a data leak.").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-invalid")), "true");
  assert.equal(await page.getByLabel("Your name").getAttribute("aria-invalid"), "false");
  // An address that has an account gets the same answer as a new one.
  await page.getByLabel("Email address").fill(ALICE.email);
  await page.getByLabel("Password").fill("some long password");
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByText("If this address can be used").waitFor();
  await page.context().close();
});

await test("guessing a password is stopped, and a false address does not help", async () => {
  const [, email, password] = process.env.HERTZ_DEMO.match(/Nova\s+email\s+(\S+)\s+password\s+(\S+)/);
  const page = await blank("guesser", { extraHTTPHeaders: { "x-real-ip": "9.9.9.9", "x-forwarded-for": "9.9.9.9" } });
  await page.goto(`${SITE}/login`);
  await page.getByLabel("Email address").fill(email);
  for (let i = 0; i < 8; i++) {
    await page.setExtraHTTPHeaders({ "x-real-ip": `9.9.9.${i}`, "x-forwarded-for": `9.9.9.${i}` });
    await page.getByLabel("Password").fill(`wrong password ${i}`);
    await Promise.all([page.waitForResponse((answer) => answer.request().method() === "POST"), page.getByRole("button", { name: "Sign in", exact: true }).click()]);
    await page.getByRole("button", { name: "Sign in", exact: true }).and(page.locator(":enabled")).waitFor();
  }
  await page.getByText("The email address or the password is not correct.").waitFor();
  await page.getByLabel("Password").fill(password); // even the right one
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByText("Too many attempts. Wait a few minutes and try again.").waitFor();
  await page.context().close();
});

await test("the in-depth security page computes for real", async () => {
  const page = await blank("reader");
  await page.goto(`${SITE}/security/details`);
  await page.getByRole("heading", { name: "Inside the encryption" }).waitFor();
  await page.getByRole("button", { name: "Next step" }).click();
  await page.locator('[aria-current="step"]').getByText("The envelope travels").waitFor();
  await page.getByRole("button", { name: "Make 12 words" }).click();
  assert.equal(await page.getByTestId("pipeline").locator("li").count(), 4);
  await page.getByRole("button", { name: "Change one word" }).click();
  await page.getByText(/The checksum is wrong|bits of the key are different/).waitFor();
  await page.getByRole("button", { name: "Copy the whole database" }).click();
  await page.getByText("Stopped at gate 7: Encryption.").waitFor();
  await page.getByLabel(/^Tries per minute/).fill("30");
  await page.getByText("1,800 tries sent, 32 checked.").waitFor();
  const code = (await page.locator("#codes strong").innerText()).replace(" ", "");
  assert.ok([totp("HERTZ2EXAMPLE2SECRET2222")].includes(code) || new Date().getSeconds() % 30 < 2, code);
  await page.context().close();
});

await test("two keys, HTTPS and the ratchet: the docs compute for real", async () => {
  const page = await blank("reader");
  await page.goto(`${SITE}/security`);
  await page.getByRole("link", { name: "Go deeper" }).first().click(); // at the top of the page
  await page.locator("#pages").getByRole("link", { name: /Asymmetric encryption/ }).click();
  await page.getByRole("heading", { name: "Two keys instead of one" }).waitFor();
  const rsa = page.getByTestId("rsa");
  await rsa.getByLabel("One letter").fill("A");
  await rsa.getByText("6517 mod 3233 = 2790").waitFor(); // the example of every textbook
  await rsa.getByText("27902753 mod 3233 = 65").waitFor();
  await rsa.getByRole("button", { name: "Break this key" }).click();
  await rsa.getByText("3233 = 53 × 61").waitFor();
  await page.getByRole("button", { name: "Measure" }).click();
  await page.getByTestId("speed").getByText(/times faster/).waitFor({ timeout: 20000 });
  await page.getByLabel("Ada’s secret number").fill("6");
  await page.getByLabel("Bob’s secret number").fill("15");
  const found = await page.getByTestId("exchange").getByText(/^finds/).allInnerTexts();
  assert.equal(found[0], found[1]);

  await page.getByRole("link", { name: /Next page/ }).click();
  await page.getByRole("heading", { name: "What the padlock of the browser means" }).waitFor();
  const tunnel = page.getByTestId("tunnel");
  for (const [mode, readers] of [["HTTP", 5], ["HTTPS", 4], ["HTTPS and end-to-end", 2]]) {
    await tunnel.getByRole("button", { name: mode, exact: true }).click();
    assert.equal(await tunnel.getByText("Meet me at eight").count(), readers, mode);
  }
  await page.getByTestId("connection").getByText("Yes, by TLS").waitFor();

  await page.getByRole("link", { name: /Next page/ }).click();
  const ratchet = page.getByTestId("ratchet");
  const open = ratchet.getByText(": Readable by the thief");
  await ratchet.getByRole("button", { name: "Steal Bob’s keys now" }).click();
  assert.equal(await open.count(), 0, "the earlier messages stay closed");
  for (const writer of ["Bob", "Ada", "Bob", "Ada"]) await ratchet.getByRole("button", { name: `${writer} writes` }).click();
  await ratchet.getByText("The conversation has healed: 2 of 7 messages were readable.").waitFor();
  assert.equal(await open.count(), 2);
  await page.context().close();
});

await test("only one message shows its options, and links can be opened", async () => {
  const shown = log(alice).getByRole("group", { name: "Message options" });
  await openRow(alice, "Team");
  await send(alice, "Read https://example.org/a?b=1. And <b>javascript:alert(1)</b>");
  await send(alice, "Second one");
  const more = async (text) => {
    const message = log(alice).locator(".group").filter({ hasText: text }).last();
    await message.hover();
    await message.getByRole("button", { name: "Message options" }).click();
  };
  await more("Second one");
  await shown.waitFor();
  await more("Read https");
  await log(alice).locator("[data-open]").filter({ hasText: "Read https" }).waitFor();
  assert.equal(await shown.count(), 1, "the first one is closed");
  await box(alice).click();
  await shown.waitFor({ state: "detached" });
  await more("Second one");
  await alice.keyboard.press("Escape");
  await shown.waitFor({ state: "detached" });
  const link = log(bob).getByRole("link", { name: "https://example.org/a?b=1", exact: true });
  await openRow(bob, "Team");
  await link.waitFor();
  assert.deepEqual(await link.evaluate(({ href, rel, target }) => [href, rel, target]), ["https://example.org/a?b=1", "noopener noreferrer nofollow", "_blank"]);
  assert.equal(await log(bob).locator('a[href^="javascript"]').count(), 0);
});

await test("what is written while a message leaves is not lost, and a failed message comes back", async () => {
  await alice.route("**/conversations/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await box(alice).fill("Slow line");
  await alice.keyboard.press("Enter");
  await box(alice).pressSequentially("Already the next");
  await log(alice).getByText("Slow line").waitFor();
  assert.equal(await box(alice).inputValue(), "Already the next");
  await alice.unroute("**/conversations/**");
  await alice.route("**/conversations/**", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await alice.keyboard.press("Enter");
  await alice.getByText("Something went wrong. Try again.").waitFor();
  assert.equal(await box(alice).inputValue(), "Already the next");
  await alice.unroute("**/conversations/**");
  problems.splice(0, problems.length, ...problems.filter((problem) => problem !== "alice: Failed to load resource: net::ERR_FAILED"));
  await box(alice).fill("");
});

await test("the shared content of a group, by kind and by month", async () => {
  const png = await alice.screenshot({ clip: { x: 0, y: 0, width: 300, height: 200 } });
  for (const file of [{ name: "sea.png", mimeType: "image/png", buffer: png }, { name: "hill.png", mimeType: "image/png", buffer: png }, { name: "plan.txt", mimeType: "text/plain", buffer: Buffer.from("the plan") }]) {
    await alice.locator('form input[type="file"]').setInputFiles(file);
    await alice.getByRole("button", { name: "Send", exact: true }).click();
    await log(alice).getByText(file.name).or(log(alice).getByRole("img", { name: file.name })).first().waitFor();
  }
  await bob.locator("section, main").getByRole("heading", { level: 2, name: /Team/ }).getByRole("button").click(); // the name opens the panel too
  const panel = bob.getByRole("dialog");
  const tile = (name) => panel.getByRole("button", { name });
  await tile(/^Photos 2/).waitFor();
  await tile(/^Links 1/).waitFor();
  await tile(/^Photos/).click();
  await panel.getByRole("button", { name: /^hill\.png, / }).click();
  const large = bob.getByRole("dialog", { name: "hill.png" });
  await large.getByRole("img").waitFor();
  await large.getByText("1 / 2").waitFor();
  await large.getByRole("button", { name: "Older photo" }).click();
  await bob.getByRole("dialog", { name: "sea.png" }).getByText("2 / 2").waitFor();
  await bob.screenshot({ path: `${SHOTS}/shared-photo.png` });
  await bob.keyboard.press("Escape");
  await tile(/^Links/).click();
  await panel.getByRole("link", { name: /example\.org/ }).waitFor();
  await tile(/^Files/).click();
  await panel.getByText("plan.txt").waitFor();
  await panel.getByRole("link", { name: "Show in the conversation" }).first().click();
  await bob.waitForURL(/\?m=\d+/);
  await panel.waitFor({ state: "detached" });
});

await test("a phone shows the logo above the list and in a conversation", async () => {
  await alice.setViewportSize({ width: 390, height: 844 });
  await alice.goto(`${SITE}/conversations`);
  const logo = alice.getByRole("link", { name: "Home page" }).filter({ visible: true });
  await logo.waitFor();
  await openRow(alice, "Team");
  await logo.waitFor();
  assert.equal(await logo.count(), 1);
  await alice.setViewportSize({ width: 1280, height: 800 });
});

await test("disappearing messages", async () => {
  await alice.getByRole("button", { name: "Conversation options" }).click();
  await alice.getByLabel("New messages disappear").selectOption({ label: "After 1 hour" });
  await alice.keyboard.press("Escape");
  await bob.getByRole("img", { name: "Messages disappear" }).waitFor();
  await send(alice, "Gone soon");
  await log(bob).getByText("Gone soon").waitFor();
  await log(bob).getByText("Disappears").waitFor();
  assert.equal(sql("select round(extract(epoch from expires_at - created_at)) from message where expires_at is not null"), "3600");
  sql("update message set expires_at = now() + interval '2 seconds' where expires_at is not null");
  await bob.reload();
  await log(bob).getByText("Gone soon").waitFor();
  await log(bob).getByText("Gone soon").waitFor({ state: "detached" });
  await bob.reload();
  await log(bob).waitFor();
  assert.equal(sql("select count(*) from message where expires_at is not null"), "0");
});

await test("another device: wrong words, right words, whole history", async () => {
  const phone = await blank("phone", { viewport: { width: 390, height: 844 } });
  await withPassword(phone, ALICE.email, ALICE.password);
  await phone.getByRole("heading", { name: "Tune this device" }).waitFor();
  await enterWords(phone, "one two three");
  await phone.getByText("These are not 12 valid words.").waitFor();
  await enterWords(phone, words.bob);
  await phone.getByText("These words belong to another key.").waitFor();
  await enterWords(phone, words.alice);
  await openRow(phone, "bob");
  await log(phone).getByText("Hello Bob").waitFor();
  await phone.screenshot({ path: `${SHOTS}/mobile-chat.png` });
  await phone.getByRole("link", { name: "Back to the conversations" }).click();
  await row(phone, "Team").waitFor();

  // The first device sees the phone, and signs it out at once.
  await alice.getByRole("link", { name: "Profile" }).click();
  await alice.getByRole("button", { name: "Sign out" }).click();
  await phone.waitForURL(`${SITE}/login`);
  await phone.context().close();
});

await test("the key stays after a logout, or leaves on request", async () => {
  expected += 2; // a list can be asked for at the very moment the session ends
  await bob.getByRole("button", { name: "Logout" }).click();
  await withGitHub(bob, "bob");
  await openRow(bob, "alice");
  await log(bob).getByText("Hello Bob").waitFor();
  await bob.goto(`${SITE}/profile`);
  await bob.getByRole("button", { name: "Log out and remove the key" }).click();
  await bob.waitForURL(`${SITE}/login`);
  await withGitHub(bob, "bob");
  await bob.getByRole("heading", { name: "Tune this device" }).waitFor();
});

await test("lost words: a new key, and the friends are warned", async () => {
  await alice.goto(direct);
  await log(alice).getByText("Hello Bob").waitFor();
  await bob.getByRole("button", { name: "I lost my words" }).click();
  await createKey(bob, "bob");
  await alice.getByText("The key of bob has changed").waitFor();
  await alice.screenshot({ path: `${SHOTS}/key-changed.png` });
  await bob.goto(`${SITE}/friends`);
  const code = await bob.getByText(/^([0-9A-F]{4} ?){4}$/).first().innerText();
  await alice.getByRole("alert").getByText(code, { exact: true }).waitFor();
  await alice.getByRole("button", { name: "It is the same" }).click();
  await send(alice, "Hello again");
  await openFromFriends(bob, "alice");
  await log(bob).getByText("Hello again").waitFor();
});

async function openFromFriends(page, name) {
  await page.goto(`${SITE}/friends`);
  await page.getByRole("button", { name: `Write to ${name}` }).click();
  await box(page).waitFor();
}

await test("profile: name, picture and password", async () => {
  await alice.goto(`${SITE}/profile`);
  await alice.getByRole("textbox", { name: "Name", exact: true }).fill("bob");
  await alice.getByRole("button", { name: "Save", exact: true }).click();
  await alice.getByText("This name is already taken.").waitFor();
  await alice.getByRole("textbox", { name: "Name", exact: true }).fill("Alice L.");
  await alice.getByRole("button", { name: "Save", exact: true }).click();
  await alice.getByRole("heading", { name: "Alice L." }).waitFor();
  await alice.locator('input[accept*="png"]').setInputFiles(`${SHOTS}/friends.png`);
  await alice.getByText("Picture saved.").waitFor();
  await alice.locator('main img[src*="/api/avatar"]').waitFor();
  await alice.waitForFunction(() => document.querySelector('main img[src*="/api/avatar"]')?.naturalWidth === 256);

  await alice.getByLabel("Current password").fill("wrong wrong wrong");
  await alice.getByLabel("New password").fill("another long one");
  await alice.getByRole("button", { name: "Change the password" }).click();
  await alice.getByText("The current password is not correct.").waitFor();
  await alice.getByLabel("Current password").fill(ALICE.password);
  await alice.getByRole("button", { name: "Change the password" }).click();
  await alice.getByText("Password changed.").waitFor();
  ALICE.password = "another long one";
  await bob.waitForTimeout(500);
  assert.notEqual(new URL(bob.url()).pathname, "/login", "only the other devices of Alice are signed out");
});

await test("two-factor sign-in is optional, and protects the data once on", async () => {
  await alice.getByRole("button", { name: "Turn it on" }).click();
  const secret = await alice.getByTestId("totp-secret").innerText();
  await alice.getByLabel("Code of your authenticator app").fill("000000");
  await alice.getByRole("button", { name: "Verify" }).click();
  await alice.getByText("This code is not correct.").waitFor();
  const used = totp(secret);
  await alice.getByLabel("Code of your authenticator app").fill(used);
  await alice.getByRole("button", { name: "Verify" }).click();
  await alice.getByText("On. After your password").waitFor();

  const page = await blank("second");
  await withPassword(page, ALICE.email, ALICE.password);
  await page.getByRole("heading", { name: "One more step" }).waitFor();
  await page.goto(`${SITE}/conversations`);
  await page.waitForURL(`${SITE}/verify`);
  expected++;
  assert.equal(await page.evaluate(() => fetch("/api/messages").then((answer) => answer.status)), 401);
  // The database refuses this session too, whatever the site asks.
  const half = sql(`select s.id from auth.session s join auth.account a on a.id = s.id_account where a.email = '${ALICE.email}' and not s.second_step order by s.created_at desc limit 1`);
  assert.equal(sql(`begin; set local role hertz_user; set local hertz.account = '${idOf("Alice L.")}'; set local hertz.session = '${half}'; select count(*) from message; commit`).split("\n").at(-2), "0");
  // The code that turned it on does not work twice.
  await page.getByLabel("Code of your authenticator app").fill(used);
  await page.getByRole("button", { name: "Verify" }).click();
  await page.getByText("This code is not correct.").waitFor();
  await page.getByLabel("Code of your authenticator app").fill(totp(secret, 1));
  await page.getByRole("button", { name: "Verify" }).click();
  await page.getByRole("heading", { name: "Tune this device" }).waitFor();
  assert.doesNotMatch(sql(`select totp_secret from auth.account where email = '${ALICE.email}'`), new RegExp(secret));
  await page.context().close();
  await alice.getByRole("button", { name: "Turn it off" }).click();
  await alice.getByRole("button", { name: "Turn it on" }).waitFor();
});

await test("a forgotten password", async () => {
  const page = await blank("reset", { locale: "fr-FR" });
  await page.goto(`${SITE}/forgot`);
  await page.getByLabel("Adresse e-mail").fill(ALICE.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await page.getByText("Regardez vos e-mails.").waitFor();
  await page.goto(await mailLink(ALICE.email, "Choisissez un nouveau mot de passe"));
  await page.getByLabel("Nouveau mot de passe").fill("a third long one");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await page.getByRole("heading", { name: "Réglez cet appareil" }).waitFor();
  await page.context().close();
  await withPassword(alice, ALICE.email, "a third long one");
  await alice.getByRole("heading", { name: "Chat" }).waitFor();
});

await test("the needle reads text on the devices and noise on the line", async () => {
  const page = await blank("visitor");
  await page.goto(SITE);
  await page.getByLabel("Try your own words").fill("Hello dial");
  for (const [value, clear] of [["5", true], ["50", false], ["95", true]]) {
    await page.getByRole("slider").fill(value);
    assert.equal((await page.locator("output").innerText()) === "Hello dial", clear);
  }
  await page.context().close();
});

await test("look, theme and language are remembered, and no page scrolls sideways", async () => {
  await alice.goto(`${SITE}/profile`);
  await alice.getByRole("button", { name: "Français" }).last().click();
  await alice.getByRole("heading", { name: "Connexion en deux étapes" }).waitFor();
  await alice.getByRole("button", { name: "Thème : clair ou sombre" }).last().click();
  for (const look of ["riso", "dusk", "phosphor"]) {
    await alice.goto(`${SITE}/profile`);
    await alice.locator(`button[data-look="${look}"]`).click();
    const paths = ["/", "/conversations", direct.replace(SITE, ""), "/friends", "/notifications", "/profile"];
    for (const width of look === "phosphor" ? [320, 390, 768, 1024, 1280] : [320, 1024]) {
      await alice.setViewportSize({ width, height: 800 });
      for (const path of paths) {
        await alice.goto(`${SITE}${path}`);
        if (path !== "/") await alice.locator("main, aside").first().waitFor({ state: "attached" });
        const page = await alice.evaluate(() => ({
          ...document.documentElement.dataset, lang: document.documentElement.lang,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        assert.deepEqual([page.look, page.theme, page.lang], [look, "dark", "fr"]);
        assert.ok(page.overflow <= 0, `${path} (${look}) at ${width}px overflows by ${page.overflow}px`);
      }
    }
  }
  const visitor = await blank("visitor", { viewport: { width: 320, height: 700 }, locale: "fr-FR" });
  for (const path of ["/", "/security", "/security/encryption", "/security/https", "/security/signal", "/security/details", "/login", "/signup", "/forgot", "/error", "/nowhere"]) {
    if (path === "/nowhere") expected++;
    await visitor.goto(`${SITE}${path}`);
    const overflow = await visitor.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `${path} overflows by ${overflow}px`);
  }
  await visitor.context().close();
});

await test("a member leaves, the creator deletes, and an account is erased", async () => {
  await alice.context().clearCookies({ name: "lang" });
  await alice.setViewportSize({ width: 1280, height: 800 });
  await alice.goto(`${SITE}/conversations`);
  await bob.goto(`${SITE}/conversations`);
  for (const [page, verb] of [[bob, "Leave"], [alice, "Delete"]]) {
    await openRow(page, "Team");
    await page.getByRole("button", { name: "Conversation options" }).click();
    await page.getByRole("button", { name: `${verb} conversation` }).click();
    await page.getByRole("button", { name: verb, exact: true }).click();
    await page.waitForURL(`${SITE}/conversations`);
    await row(page, "Team").waitFor({ state: "detached" });
  }
  await alice.goto(`${SITE}/profile`);
  await alice.getByRole("button", { name: "Delete my account" }).click();
  await alice.getByLabel("Type your name to confirm: Alice L.").fill("Alice L.");
  await alice.getByRole("dialog").getByRole("button", { name: "Delete my account" }).click();
  await alice.waitForURL(`${SITE}/login`);
  const keys = await alice.evaluate(() => new Promise((done) => {
    const opening = indexedDB.open("hertz");
    opening.onsuccess = () => {
      const count = opening.result.transaction("identities").objectStore("identities").count();
      count.onsuccess = () => done(count.result);
    };
  }));
  assert.equal(keys, 0, "the private keys left this browser too");
  await row(bob, "Alice L.").waitFor({ state: "detached" });
  assert.equal(sql("select count(*) from auth.account where email = 'alice@example.test'"), "0");
  assert.equal(sql("select count(*) from message m left join users u on u.id = m.id_user where u.id is null"), "0");
});

await test("sign-in errors and redirects stay on the site", async () => {
  const page = await blank("stranger");
  await page.goto(`${SITE}/auth/v1/callback?code=wrong`);
  await page.getByText("The sign-in did not work").waitFor();
  await page.goto(`${SITE}/auth/confirm?token=wrong`);
  await page.getByText("The sign-in did not work").waitFor();
  await page.goto(`${SITE}/friends`);
  assert.equal(page.url(), `${SITE}/login`);
  expected++;
  assert.equal(await page.evaluate(() => fetch("/api/snapshot").then((answer) => answer.status)), 401);
});

await browser.close();
// Chrome reports the 401 and 404 answers that the tests cause.
const refused = problems.filter((problem) => /status of 40[134]/.test(problem));
const others = [...new Set(problems.filter((problem) => !refused.includes(problem)))];
if (refused.length > expected) others.push(...refused);
console.log(others.length ? `Browser console:\n${others.join("\n")}` : "ok    the browser console is clean");
process.exit(others.length ? 1 : 0);
