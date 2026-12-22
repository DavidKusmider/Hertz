---
title: Playwright
date: 2026-12-22
tags: [hertz, tech-stack, testing, developer]
aliases: [End-to-end test, E2E]
---

![Playwright](../assets/banners/tech/playwright.svg)

# Playwright

[Playwright](https://playwright.dev/) drives a real browser from a program. Hertz uses version 1.63 with Chromium, for the test and for the demo video.

## The idea

The test does what a person does: it looks for a button by its name, clicks, and looks at the screen.

![The test finds a button by its name, waits until it can be clicked, clicks in the window of Alice, and checks the window of Bob](../assets/diagrams/tech/playwright.svg)

The same steps in Mermaid:

```mermaid
flowchart LR
    A["Test<br/>getByRole"] --> B["Wait<br/>visible, enabled"] --> C["Click<br/>window of Alice"] --> D["Check<br/>window of Bob"]
```

## In Hertz: several people

Each person gets a **context**: a browser with its own cookies and its own [IndexedDB](indexeddb.md), like another computer. From `tests/e2e.mjs`:

```js
const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "en-GB", viewport: { width: 1280, height: 800 }, ...options });
const page = await context.newPage();
```

To send a message is then:

```js
async function send(page, text) {
  await box(page).fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}
```

And the answer is checked on the other side:

```js
await alice.getByText("bob is typing…").waitFor();
```

There is no "wait two seconds". Playwright tries again until it is true, or until 8 seconds have passed.

## In Hertz: more than the screen

| What | How |
|---|---|
| The microphone | Chromium plays a false one: `--use-fake-device-for-media-stream` |
| The emails | The test reads them in [Mailpit](../10-emails.md#on-your-computer-mailpit) |
| Nothing in clear | The test searches the database and the files for the texts |
| Hidden errors | Any warning in the console of the browser fails the test |

See [Testing](../13-testing.md) for the complete list.

## Try it yourself

Save this as `try-browser.mjs`:

```js run
import { chromium } from "playwright";

const browser = await chromium.launch(); // { headless: false } shows the window
const page = await browser.newPage();
await page.setContent(`<button onclick="this.after(' Signal received')">Send</button>`);
await page.getByRole("button", { name: "Send" }).click();
await page.getByText("Signal received").waitFor();
await page.screenshot({ path: "test-results/try.png" });
console.log("It works. Look at test-results/try.png");
await browser.close();
```

## Traps

- **Look for a name, not for a class.** `getByRole("button", { name: "Send" })` still works after a new design, and proves that a screen reader finds the button too.
- **A test that passes alone and fails with the others** depends on their order. Each group of tests should make its own people.
- **Only Chromium is tested here.** Safari and Firefox need a check by hand.

Related: [Testing](../13-testing.md) · [ESLint](eslint.md) · [Headless UI](headless-ui.md)
