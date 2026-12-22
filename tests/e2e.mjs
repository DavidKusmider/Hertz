// Browser test on the Docker stack, started by tests/run.sh.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const SITE = "https://localhost:8443";
const MAIL = "http://localhost:8026";
const SHOTS = "test-results";
mkdirSync(SHOTS, { recursive: true });

const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();
const sql = (query) => docker("exec", "hertz-test-db-1", "psql", "-U", "postgres", "-d", "hertz", "-tAc", query);
const files = () => docker("exec", "hertz-test-app-1", "sh", "-c", "ls /data/files/shared");

// Mailpit has an address of its own: only the site needs the encrypted line.
const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP fake-github 127.0.0.1"] });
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
function totp(secret) {
  const bits = [...secret].map((char) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(char).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const time = Buffer.alloc(8);
  time.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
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
  assert.match(sql("select encrypted_password from auth.users where email='alice@example.test'"), /^\$2[aby]\$/);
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
    return sql(`begin; set local role authenticated; set local request.jwt.claims = '{"sub":"${id}","role":"authenticated"}'; ${query}; commit`);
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
  assert.equal(await bob.getByText("alice is now your friend").count(), 0);
  await bob.getByRole("button", { name: /^All/ }).click();
  await bob.screenshot({ path: `${SHOTS}/notifications.png` });
  await bob.getByRole("button", { name: "Mark all as read" }).click();
  await bob.getByRole("link", { name: "Notifications", exact: true }).waitFor();
  await bob.getByRole("button", { name: "Remove this notification" }).first().click();
  await bob.getByText("alice made you a co-admin").waitFor({ state: "detached" });
  await bob.getByRole("button", { name: "Clear the read ones" }).click();
  await bob.getByText("You have no notifications.").waitFor();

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
});

await test("two-factor sign-in is optional, and protects the data once on", async () => {
  await alice.getByRole("button", { name: "Turn it on" }).click();
  const secret = await alice.getByTestId("totp-secret").innerText();
  await alice.getByLabel("Code of your authenticator app").fill("000000");
  await alice.getByRole("button", { name: "Verify" }).click();
  await alice.getByText("This code is not correct.").waitFor();
  await alice.getByLabel("Code of your authenticator app").fill(totp(secret));
  await alice.getByRole("button", { name: "Verify" }).click();
  await alice.getByText("On. After your password").waitFor();

  const page = await blank("second");
  await withPassword(page, ALICE.email, ALICE.password);
  await page.getByRole("heading", { name: "One more step" }).waitFor();
  await page.goto(`${SITE}/conversations`);
  await page.waitForURL(`${SITE}/verify`);
  expected++;
  assert.equal(await page.evaluate(() => fetch("/api/messages").then((answer) => answer.status)), 401);
  await page.getByLabel("Code of your authenticator app").fill(totp(secret));
  await page.getByRole("button", { name: "Verify" }).click();
  await page.getByRole("heading", { name: "Tune this device" }).waitFor();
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
  await page.goto(await mailLink(ALICE.email, "Choose a new password"));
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
  for (const path of ["/", "/security", "/login", "/signup", "/forgot", "/error", "/nowhere"]) {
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
  await row(bob, "Alice L.").waitFor({ state: "detached" });
  assert.equal(sql("select count(*) from auth.users where email='alice@example.test'"), "0");
  assert.equal(sql("select count(*) from message m left join users u on u.id = m.id_user where u.id is null"), "0");
});

await test("sign-in errors and redirects stay on the site", async () => {
  const page = await blank("stranger");
  await page.goto(`${SITE}/auth/callback?code=wrong`);
  await page.getByText("The sign-in did not work").waitFor();
  await page.goto(`${SITE}/auth/confirm?token_hash=wrong&type=email`);
  await page.getByText("The sign-in did not work").waitFor();
  await page.goto(`${SITE}/friends`);
  assert.equal(page.url(), `${SITE}/login`);
  expected++;
  assert.equal(await page.evaluate(() => fetch("/api/snapshot").then((answer) => answer.status)), 401);
});

await browser.close();
// Chrome reports the 401 and 404 answers that the tests cause.
const refused = problems.filter((problem) => /status of 40[14]/.test(problem));
const others = [...new Set(problems.filter((problem) => !refused.includes(problem)))];
if (refused.length > expected) others.push(...refused);
console.log(others.length ? `Browser console:\n${others.join("\n")}` : "ok    the browser console is clean");
process.exit(others.length ? 1 : 0);
