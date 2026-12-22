---
title: Playwright
date: 2026-12-22
tags: [hertz, tech-stack, testing, quality]
aliases: [End-to-end tests, Browser automation]
---

![Playwright](../assets/banners/tech/playwright.svg)

# Playwright

[Playwright](https://playwright.dev/) controls a real browser. The tests of Hertz open several of them at once, sign in as different people, and check that they really talk to each other.

## From a locator to an action

![The test resolves a locator by role and name, waits until the element can receive the click, acts in the window of Alice, and checks the window of Bob](../assets/diagrams/tech/playwright.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    A["locator<br/>getByRole(name)"] --> B["actionability<br/>visible, stable, enabled,<br/>receives the events"] --> C["real input event<br/>context of Alice"] --> D["assertion, retried<br/>context of Bob"]
    B -.->|"not yet"| A
```

</details>

1. The test looks for a button **by its name**, as a person or a screen reader does.
2. Playwright waits until the button is visible and can be clicked.
3. It clicks in the window of Alice.
4. It waits for the result in the window of Bob.

There is no fixed pause, so the tests are fast and do not fail by chance.

## In Hertz

`tests/e2e.mjs` contains 44 checks. They run on the real containers, with an empty database of their own:

```bash
npm test
```

They cover the features, and the security too. After the messages are exchanged, one test searches the database for their text and must find nothing. Another one guesses passwords until it is stopped.

What they do not cover: Firefox, Safari, and the real services such as Google.

## More technical

[Playwright](https://playwright.dev/) 1.63 drives Chromium through the *Chrome DevTools Protocol*. In Hertz it is the test of the whole system: the real image, Caddy with TLS, PostgreSQL with its policies, and several people at the same time. End-to-end encryption cannot be tested in one half only.

### Locators and actions

- A **locator** is a query, not an element. It is resolved again at each attempt, so a new render does not break it.
- The click is an input event of the browser, at coordinates, after a *hit test*. An invisible layer on the button makes the test fail, as it would block a person.
- No fixed pause: each step retries until its limit, 8 seconds here.

### Several people

A **context** is an isolated profile: its own cookies, IndexedDB and permissions. From `tests/e2e.mjs`:

```js
const context = await browser.newContext({ ignoreHTTPSErrors: true, locale: "en-GB", viewport: { width: 1280, height: 800 }, ...options });
const page = await context.newPage();
```

One context for each person means that Bob really has only his keys. What he reads was decrypted by him:

```js
await alice.getByText("bob is typing…").waitFor();
```

### What is asserted about security

| Property | Test |
|---|---|
| Nothing readable at rest | "the database only holds encrypted text" searches the tables. The voice test does the same in the files |
| Output encoding | "HTML stays text", and "a message made to break the page does not" |
| Origin, form token, headers, cookie flags, private files | "the gates: headers, origin, form token, private files and cookies" |
| `state` of OAuth | "a forged answer of GitHub opens nothing" |
| Limits, forged `X-Real-IP` | "guessing a password is stopped, and a false address does not help" |
| The second factor holds in the database | "two-factor sign-in is optional, and protects the data once on" |
| Rights of a co-admin | "co-admins: named by the owner, limited by the database" |
| CSP | Any warning or error in the console fails the run. A blocked script writes one |
| TLS | "HTTPS: the certificate is signed by the local authority, and HTTP leads to it" |

See [Testing](../13-testing.md) for the complete list.

### The false devices

| Need | Stand-in |
|---|---|
| Microphone | `--use-fake-device-for-media-stream`: Chromium plays a tone |
| Mailbox | The API of [Mailpit](09-nodemailer.md) |
| GitHub and the list of leaked passwords | `tests/fake-github/server.mjs`, a small HTTP server |

The false GitHub checks the PKCE challenge, so this part is tested. The real services, their certificates and their consent pages are not.

### The browser under test is not a hardened one

> [!CAUTION]
> `ignoreHTTPSErrors` disables the validation of the certificate in these contexts: the authority is local. One test checks the chain apart: `curl --cacert` with the exported root, and nothing disabled. Never open an unknown page in an automated browser with your own profile: the control port gives full access to it.

### Verify

The complete test, on an empty database and with its own containers, in about two minutes:

```bash
npm test
```

And isolation between two contexts. Save this as `try-browser.mjs`:

```js run
import { chromium } from "playwright";

const browser = await chromium.launch(); // { headless: false } shows the window
const [ada, bob] = await Promise.all([browser.newContext(), browser.newContext()]);
for (const context of [ada, bob]) await context.route("https://example.test/", (route) => route.fulfill({ contentType: "text/html", body: `<button onclick="this.disabled = true">Send</button>` }));
const [page, other] = await Promise.all([ada.newPage(), bob.newPage()]);
await Promise.all([page, other].map((one) => one.goto("https://example.test/")));

await page.evaluate(() => localStorage.setItem("secret", "of Ada"));
console.log("Ada:", await page.evaluate(() => localStorage.getItem("secret")));
console.log("Bob:", await other.evaluate(() => localStorage.getItem("secret")));

await page.getByRole("button", { name: "Send" }).click();
console.log("disabled for Ada:", await page.getByRole("button").isDisabled(), "for Bob:", await other.getByRole("button").isDisabled());
await browser.close();
```

### Limits

- **Only Chromium is tested.** Firefox and Safari differ on `MediaRecorder`, storage and Web Crypto errors.
- **A test proves the presence of what it looks for.** It does not replace a review, a fuzzer on the actions, or a penetration test.

Related: [Testing](../13-testing.md) · [ESLint](18-eslint.md) · [Headless UI](15-headless-ui.md)
