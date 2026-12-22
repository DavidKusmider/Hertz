// The demo: Ada opens an account, and talks to three people who answer for real.
// Started by record.sh.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { PICTURES } from "./pictures.mjs";
import { takeShots } from "./shots.mjs";

const SITE = "https://localhost:8543";
const MAIL = "http://localhost:8126";
const { WORK } = process.env;
const SIZE = { width: 1280, height: 800 };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
async function open(options = {}) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "en-GB", colorScheme: "dark", viewport: SIZE, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  return page;
}

/** One of the four demo people, in a browser of their own. */
export async function signIn(name, options) {
  const [, email, password, words] = process.env.HERTZ_DEMO.match(new RegExp(`${name}\\s+email\\s+(\\S+)\\s+password\\s+(\\S+)\\s+12 words\\s+(.+)`));
  const page = await open(options);
  await page.goto(`${SITE}/login`);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByLabel("Your 12 words").fill(words);
  await page.getByRole("button", { name: "Read my messages" }).click();
  await page.getByRole("heading", { name: "Chat" }).waitFor();
  return page;
}

const files = {};
{
  const page = await open({ viewport: { width: 1200, height: 800 } });
  for (const [name, svg] of Object.entries(PICTURES)) {
    await page.setContent(`<body style="margin:0">${svg}`);
    files[name] = join(WORK, name);
    await page.screenshot({ path: files[name] });
  }
  await page.context().close();
}

// ------------------------------------------------------------- The camera
const frames = [];
const captions = [];
const writing = [];
async function film(page) {
  const camera = await page.context().newCDPSession(page);
  camera.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const path = join(WORK, `f${String(frames.length).padStart(5, "0")}.jpg`);
    frames.push({ path, time: metadata.timestamp });
    writing.push(writeFile(path, data, "base64"));
    camera.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await camera.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: SIZE.width, maxHeight: SIZE.height });
  return () => camera.send("Page.stopScreencast");
}
const say = (text) => captions.push({ text, time: Date.now() / 1000 });

// ---------------------------------------------------------- A calm hand
let hand = [640, 400];
async function go(page, target) {
  await target.waitFor();
  await target.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await target.boundingBox();
  const [toX, toY] = [x + Math.min(width / 2, 220), y + height / 2];
  const [fromX, fromY] = hand;
  const steps = Math.round(14 + Math.hypot(toX - fromX, toY - fromY) / 40);
  for (let i = 1; i <= steps; i++) {
    const part = i / steps;
    const ease = part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2;
    await page.mouse.move(fromX + (toX - fromX) * ease, fromY + (toY - fromY) * ease);
    await wait(12);
  }
  hand = [toX, toY];
}
async function click(page, target, after = 450) {
  await go(page, target);
  await wait(120);
  await page.mouse.down();
  await wait(70);
  await page.mouse.up();
  await wait(after);
}
async function type(page, target, text, delay = 38) {
  await click(page, target, 100);
  await page.keyboard.type(text, { delay });
  await wait(250);
}

const button = (page, name, options) => page.getByRole("button", { name, ...options });
const box = (page) => page.getByPlaceholder("Write a message");
const log = (page) => page.getByRole("log");
const message = (page, text) => log(page).locator(".group").filter({ hasText: text }).last();
async function send(page, text, delay = 30) {
  await box(page).pressSequentially(text, { delay });
  await page.keyboard.press("Enter");
}
async function attach(page, name, text) {
  await page.locator('form input[type="file"]').setInputFiles(files[name]);
  if (text) await box(page).fill(text);
  await button(page, "Send", { exact: true }).click();
  await log(page).getByRole("img", { name }).waitFor();
}

if (process.env.ONLY !== "shots") await record();
else await prepare();
await takeShots(signIn, SITE);
await browser.close();

/** The same group, without the film: for pictures only. */
async function prepare() {
  const [nova, marco, ines] = await Promise.all(["Nova", "Marco", "Inès"].map((name) => signIn(name)));
  await button(nova, "New conversation").click();
  for (const name of ["Marco", "Inès", "Theo"]) await nova.getByRole("checkbox", { name }).check();
  await nova.getByLabel("Group name").fill("Radio club");
  await button(nova, "Create group").click();
  await box(nova).waitFor();
  await customise(nova);
  for (const page of [marco, ines]) await page.locator("aside").getByRole("link", { name: /Radio club/ }).click();
  await talk(nova, marco, ines);
}
async function customise(page) {
  await button(page, "Conversation options").click();
  await button(page, "Customise the group").click();
  await page.getByLabel("Description").fill("Antennas, long cables and late nights");
  await button(page, "📡").click();
  await button(page, "Colour 3").click();
  await button(page, "Save", { exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
}
async function talk(first, marco, ines) {
  await attach(marco, "antenna.png", "The antenna is on the roof!");
  await send(ines, "Bravo! The map of tonight: https://example.org/sky-map");
  await attach(ines, "night-sky.png");
  await attach(marco, "workbench.png");
  await button(marco, "Record a voice message").click();
  await wait(3500);
  await button(marco, "Send the voice message").click();
  await send(first, "I bring the long cable. See you at eight.");
}

async function record() {
  const [marco, ines] = await Promise.all([signIn("Marco"), signIn("Inès")]);
  const ada = await open();
  await ada.addInitScript(await readFile(new URL("cursor.js", import.meta.url), "utf8"));
  await ada.goto(SITE);
  await wait(1200);
  const stop = await film(ada);

  say("Hertz: private messages, encrypted from one device to the other");
  await wait(1500);
  const needle = await ada.locator(".tuner-range").boundingBox();
  await go(ada, ada.locator(".tuner-range"));
  await ada.mouse.move(needle.x + needle.width * 0.06, needle.y + needle.height / 2, { steps: 25 });
  await ada.mouse.down();
  say("On a device it is text. On the line it is only noise");
  for (const [to, pause] of [[0.5, 1100], [0.95, 900]]) {
    await ada.mouse.move(needle.x + needle.width * to, needle.y + needle.height / 2, { steps: 60 });
    hand = [needle.x + needle.width * to, needle.y + needle.height / 2];
    await wait(pause);
  }
  await ada.mouse.up();

  say("An account needs an email address and a password");
  await click(ada, ada.getByRole("link", { name: "Create an account" }).first(), 900);
  await type(ada, ada.getByLabel("Your name"), "Ada");
  await type(ada, ada.getByLabel("Email address"), "ada@example.com");
  await type(ada, ada.getByLabel("Password"), `Demo-${crypto.randomUUID().slice(0, 13)}`, 25);
  await click(ada, button(ada, "Create my account"), 200);
  await ada.getByText("Check your inbox.").waitFor();
  await wait(900);
  let mail;
  while (!mail) {
    const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent('to:ada@example.com subject:"Confirm"')}`)).json();
    if (messages.length) mail = await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json();
    else await wait(250);
  }
  await ada.goto(mail.HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));

  say("The private key is made in the browser. 12 words can bring it back");
  await ada.getByTestId("phrase").waitFor();
  await go(ada, ada.getByTestId("phrase"));
  await wait(1700);
  await click(ada, ada.getByLabel("I have written them down"), 300);
  await click(ada, button(ada, "Create my key"), 200);
  await ada.getByRole("heading", { name: "Chat" }).waitFor();
  await wait(700);

  say("A group, with people who are already here");
  await click(ada, button(ada, "New conversation"), 700);
  for (const name of ["Marco", "Inès", "Nova"]) await click(ada, ada.getByRole("checkbox", { name }), 150);
  await type(ada, ada.getByLabel("Group name"), "Radio club");
  await click(ada, button(ada, "Create group"), 200);
  await box(ada).waitFor();
  for (const page of [marco, ines]) await page.locator("aside").getByRole("link", { name: /Radio club/ }).click();

  say("Messages, photos and links arrive at once, decrypted on each device");
  await go(ada, box(ada));
  const photo = attach(marco, "antenna.png", "The antenna is on the roof!");
  await photo;
  await wait(900);
  await send(ines, "Bravo! The map of tonight: https://example.org/sky-map", 45);
  await wait(500);
  await Promise.all([attach(ines, "night-sky.png"), type(ada, box(ada), "I bring the long cable. See you at eight.")]);
  await click(ada, button(ada, "Send", { exact: true }), 600);
  await attach(marco, "workbench.png");
  await wait(600);

  say("Reply, react, forward: only one message shows its options");
  await go(ada, message(ada, "Bravo!"));
  await click(ada, message(ada, "Bravo!").getByRole("button", { name: "Message options" }), 900);
  await go(ada, message(ada, "I bring the long cable"));
  await click(ada, message(ada, "I bring the long cable").getByRole("button", { name: "Message options" }), 900);
  await go(ada, message(ada, "Bravo!"));
  await click(ada, message(ada, "Bravo!").getByRole("button", { name: "Message options" }), 500);
  await click(ada, message(ada, "Bravo!").getByRole("button", { name: "React with 🎉" }), 900);

  say("Voice messages are encrypted too");
  await click(ada, button(ada, "Record a voice message"), 2800);
  await click(ada, button(ada, "Send the voice message"), 900);
  await click(ada, log(ada).getByRole("button", { name: "Play the voice message" }).last(), 2200);

  say("Click on the name of the group: everything shared, sorted by kind");
  const panel = ada.getByRole("dialog");
  await click(ada, button(ada, /^Radio club/), 1500);
  await click(ada, panel.getByRole("button", { name: /^Photos/ }), 1400);
  await click(ada, panel.getByRole("button", { name: /^night-sky/ }), 1500);
  await click(ada, button(ada, "Older photo"), 1200);
  await ada.keyboard.press("Escape");
  await wait(600);
  await click(ada, panel.getByRole("button", { name: /^Links/ }), 1200);
  await click(ada, panel.getByRole("button", { name: "Back" }), 700);

  say("Each group has its own emoji, colour and description");
  await click(ada, button(ada, "Customise the group"), 700);
  await type(ada, ada.getByLabel("Description"), "Antennas, long cables and late nights", 22);
  await click(ada, button(ada, "📡"), 250);
  await click(ada, button(ada, "Colour 3"), 400);
  await click(ada, button(ada, "Save", { exact: true }), 1200);

  say("Day or night, and four looks");
  await click(ada, button(ada, "Theme: light or dark").first(), 1500);
  await click(ada, button(ada, "Theme: light or dark").first(), 900);

  say("The security docs let you try everything, even steal a key");
  await click(ada, ada.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Security docs" }), 1300);
  await click(ada, ada.getByRole("navigation", { name: "Pages of the documentation" }).getByRole("link", { name: "Signal and WhatsApp" }), 1000);
  const ratchet = ada.getByTestId("ratchet");
  await ratchet.evaluate((element) => element.scrollIntoView({ behavior: "smooth", block: "center" }));
  await wait(1300);
  await click(ada, button(ratchet, "Steal Bob’s keys now"), 900);
  for (const writer of ["Bob", "Ada", "Bob"]) await click(ada, button(ratchet, `${writer} writes`), 700);
  await wait(1500);

  say("Hertz. Run it with one command: docker compose up");
  await ada.goto(SITE);
  await wait(3200);
  await stop();
  const end = Date.now() / 1000;
  // Nova takes the pictures of the README, and shows what an admin can do.
  await ada.goto(`${SITE}/conversations`);
  await ada.locator("aside").getByRole("link", { name: /Radio club/ }).click();
  await button(ada, "Conversation options").click();
  await button(ada, "Make co-admin: Nova").click();
  await button(ada, "Take back the role of Nova").waitFor();
  await Promise.all(writing);

  // Each picture stays until the next one.
  const list = (items) => items.map(({ path, time }, i) => `file '${path}'\nduration ${Math.max(0.001, (items[i + 1]?.time ?? end) - time).toFixed(4)}`).join("\n") + `\nfile '${items.at(-1).path}'\n`;
  captions[0].time = frames[0].time;
  await writeFile(join(WORK, "frames.txt"), list(frames));
  const font = (await readFile(new URL("../../src/app/fonts/onest-latin.woff2", import.meta.url))).toString("base64");
  const strip = await open({ viewport: { width: SIZE.width, height: 64 } });
  for (const [index, caption] of captions.entries()) {
    caption.path = join(WORK, `caption${index}.png`);
    await strip.setContent(`<style>@font-face{font-family:o;src:url(data:font/woff2;base64,${font});font-weight:100 900}
      body{margin:0;height:64px;display:flex;align-items:center;justify-content:center;gap:16px;background:#1b0d2c;color:#f3ebfc;font:600 25px o}i{position:absolute;left:0;bottom:0;height:5px;background:#cdf24e;width:${((index + 1) / captions.length) * 100}%}</style>
      <span>${caption.text}</span><i></i>`);
    await strip.evaluate(() => document.fonts.ready);
    await strip.screenshot({ path: caption.path });
  }
  await writeFile(join(WORK, "captions.txt"), list(captions));
  console.log(`${frames.length} pictures, ${Math.round(end - frames[0].time)} seconds`);
}
