// Browser test on the Docker stack, started by tests/run.sh.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { constants, publicEncrypt } from "node:crypto";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const SITE = "http://localhost:3000";
const SHOTS = "test-results";
mkdirSync(SHOTS, { recursive: true });

const sql = (query) =>
  execFileSync("docker", ["exec", "hertz-test-db-1", "psql", "-U", "postgres", "-d", "hertz", "-tAc", query], {
    encoding: "utf8",
  }).trim();

const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP fake-github 127.0.0.1"] });
const problems = [];

async function signIn(page, name) {
  await page.goto(SITE);
  await page.getByRole("button", { name: "Login with GitHub" }).click();
  await page.getByRole("link", { name }).click();
  await page.getByRole("link", { name: "Go to conversations" }).click();
  await page.getByText("Select a chat or start a new conversation").waitFor({ state: "attached" });
}

async function open(name, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(`${name}: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`${name}: ${error.message}`));
  await signIn(page, name);
  return page;
}

async function send(page, text) {
  await page.getByPlaceholder("Write a message").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

const conversation = (page, name) => page.locator("aside").getByRole("link", { name });
const openConversation = async (page, name) => {
  await conversation(page, name).click();
  await page.getByPlaceholder("Write a message").waitFor();
};

async function test(name, run) {
  try {
    await run();
    console.log(`ok    ${name}`);
  } catch (error) {
    console.log(`FAIL  ${name}\n${error.message}`);
    await alice?.screenshot({ path: `${SHOTS}/failure.png` });
    process.exit(1);
  }
}

let alice, bob, carol;

await test("three people sign in", async () => {
  bob = await open("bob");
  carol = await open("carol");
  alice = await open("alice");
});

await test("the creator is a member, and the group appears for others without a reload", async () => {
  await alice.getByRole("button", { name: "New group" }).click();
  await alice.getByLabel("Name").fill("Team");
  await alice.getByLabel("Search people").fill("BO");
  await alice.getByRole("checkbox", { name: "bob" }).check();
  await alice.screenshot({ path: `${SHOTS}/new-group.png` });
  await alice.getByRole("button", { name: "Create" }).click();
  await alice.getByText("Group created successfully!").waitFor();
  await conversation(alice, "Team").waitFor();
  await conversation(bob, "Team").waitFor();
  assert.equal(await conversation(carol, "Team").count(), 0);
});

await test("messages arrive once, live, in both directions", async () => {
  await openConversation(alice, "Team");
  await openConversation(bob, "Team");
  await bob.waitForTimeout(500);
  await send(alice, "Hello Bob, ça va ? 👋");
  await bob.getByText("Hello Bob, ça va ? 👋").waitFor();
  await send(bob, "Hi Alice!");
  await alice.getByText("Hi Alice!").waitFor();
  assert.equal(await alice.getByText("Hello Bob").count(), 1);
});

await test("a long message is delivered", async () => {
  const long = `${"long ".repeat(500)}end`;
  await send(alice, long);
  await bob.getByText(long).waitFor();
  await alice.screenshot({ path: `${SHOTS}/chat.png` });
});

await test("the database only holds encrypted text", () => {
  assert.equal(sql("select count(*) from message where content like '%Hello%' or content like '%long%'"), "0");
  assert.equal(sql("select count(*) from message"), "3");
});

await test("messages of the first version are still readable", async () => {
  const [bobId, key] = [sql("select id from users where user_pseudo='bob'"), sql("select public_key from users where user_pseudo='bob'")];
  const content = publicEncrypt({ key, padding: constants.RSA_PKCS1_PADDING }, Buffer.from("old message")).toString("base64");
  sql(`insert into message (content, id_user, id_group)
    select '${JSON.stringify([[bobId, { content }]])}', id_user_creator, id from "group"`);
  await bob.reload();
  await bob.getByText("old message").waitFor();
});

await test("history survives a logout and a new login", async () => {
  await bob.getByRole("button", { name: "Logout" }).click();
  await bob.getByRole("button", { name: "Login with GitHub" }).waitFor();
  await signIn(bob, "bob");
  await openConversation(bob, "Team");
  await bob.getByText("Hello Bob").waitFor();
  assert.equal(await bob.getByText("cannot be decrypted").count(), 0);
});

await test("a device without the key says so", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const other = await context.newPage();
  await signIn(other, "carol");
  sql("insert into user_group (id_group, id_user) select g.id, u.id from \"group\" g, users u where user_pseudo='carol'");
  await other.reload();
  await openConversation(other, "Team");
  await other.getByText("cannot be decrypted").first().waitFor();
  await context.close();
  sql("delete from user_group where id_user = (select id from users where user_pseudo='carol')");
});

await test("a non-member cannot open the conversation", async () => {
  await carol.goto(alice.url());
  await carol.waitForURL(`${SITE}/conversations`);
});

await test("friends: add two, refuse nothing silently, remove one", async () => {
  await alice.goto(`${SITE}/friends`);
  for (const name of ["bob", "carol"]) {
    await alice.getByRole("button", { name: "Add a friend" }).click();
    await alice.getByRole("combobox").fill(name);
    await alice.keyboard.press("Enter");
    await alice.getByRole("button", { name: "Add", exact: true }).click();
    await alice.getByRole("button", { name: `Remove ${name}` }).waitFor();
  }
  await alice.screenshot({ path: `${SHOTS}/friends.png` });
  await alice.getByRole("button", { name: "Remove bob" }).click();
  await alice.getByRole("button", { name: "Remove bob" }).waitFor({ state: "detached" });
  assert.equal(await alice.getByRole("button", { name: "Remove carol" }).count(), 1);
});

await test("phone: list, then conversation, then back", async () => {
  await alice.setViewportSize({ width: 390, height: 844 });
  await alice.goto(`${SITE}/conversations`);
  await conversation(alice, "Team").waitFor();
  await alice.screenshot({ path: `${SHOTS}/mobile-list.png` });
  await openConversation(alice, "Team");
  await alice.getByText("Hi Alice!").waitFor();
  await alice.screenshot({ path: `${SHOTS}/mobile-chat.png` });
  await alice.getByRole("link", { name: "Back to the conversations" }).click();
  await conversation(alice, "Team").waitFor();
  await alice.setViewportSize({ width: 1280, height: 800 });
});

await test("a member leaves, then the creator deletes", async () => {
  for (const [page, verb] of [[bob, "Leave"], [alice, "Delete"]]) {
    if (page === alice) await openConversation(page, "Team");
    await page.getByRole("button", { name: "Conversation options" }).click();
    await page.getByRole("button", { name: verb }).click();
    await page.getByRole("heading", { name: `${verb} conversation` }).waitFor();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: verb, exact: true }).last().click();
    await page.waitForURL(`${SITE}/conversations`);
    await conversation(page, "Team").waitFor({ state: "detached" });
  }
  assert.equal(sql('select count(*) from "group"'), "0");
});

await test("sign-in errors and redirects stay on the site", async () => {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${SITE}/auth/callback?code=wrong`);
  await page.getByText("The sign-in did not work").waitFor();
  await page.goto(`${SITE}/friends`);
  assert.equal(page.url(), `${SITE}/`);
});

await browser.close();
console.log(problems.length ? `Browser console:\n${[...new Set(problems)].join("\n")}` : "ok    the browser console is clean");
process.exit(problems.length ? 1 : 0);
