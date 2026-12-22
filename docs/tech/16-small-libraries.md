---
title: Small libraries
date: 2026-12-22
tags: [hertz, tech-stack, interface, dependencies, supply-chain]
aliases: [clsx, react-icons, react-hot-toast, uqr, Supply chain]
---

![Small libraries](../assets/banners/tech/small-libraries.svg)

# Small libraries

Four packages do one small thing each. They are short, so they can be read in a few minutes and replaced easily.

## What each one does

![clsx joins class names, react-icons draws, react-hot-toast tells, uqr draws a QR code](../assets/diagrams/tech/small-libraries.svg)

<details>
<summary>The same list in Mermaid</summary>

```mermaid
flowchart TB
    H["Hertz"] --> A["clsx 2.1<br/>browser and server"]
    H --> B["react-icons 5.7<br/>browser and server"]
    H --> C["react-hot-toast 2.6<br/>browser, writes styles"]
    H --> D["uqr 0.1<br/>server only, sees a secret"]
```

</details>

| Package | What it does | Where |
|---|---|---|
| `clsx` | Joins class names, with conditions | Browser and server |
| `react-icons` | The icons, as components | Browser and server |
| `react-hot-toast` | The short messages at the edge of the screen | Browser |
| `uqr` | Draws the QR code of the two-factor sign-in | Server only |

Why care about such small packages? In the browser, their code runs **in the same page as your keys**. A malicious update of any of them could read your messages. Fewer packages means fewer people to trust.

The QR code is the best example. It contains the secret of the two-factor sign-in. Many sites ask an online service to draw it, and give the secret away. Hertz draws it on its own server.

The versions are fixed in `package-lock.json`, with a fingerprint for each package. `npm audit` lists the known flaws.

## More technical

Four packages with one function each. Their code runs in the origin of Hertz, with the same power as ours: in the browser, any of them could use the keys. Their size is a security argument, because they can be read.

### clsx

Joins class names and drops the false values. No dependency, one function:

```js run
import clsx from "clsx";
const isMine = true, isDeleted = false;
console.log(clsx("bubble", isMine && "bg-sky-bubble", isDeleted && "italic"));
```

### react-icons

Each icon is a function that returns an inline `<svg>`. The build keeps the ones that are imported (*tree shaking*). Inline SVG needs no request and no exception in the CSP. Hertz uses `react-icons/hi2` for the interface and `react-icons/fa6` for the logos of the sign-in services.

```tsx
<HiXMark size={24} aria-hidden="true" />
```

### react-hot-toast

Short messages in a live region (`aria-live`), so a screen reader announces them. From `src/app/components/shell/HertzProvider.tsx`:

```tsx
toast.error(t(result.error));
```

The text comes from the closed set `Text`, never from the server as free text.

This library inserts a `<style>` element at run time, which `style-src` refuses. It reads `window.__nonce__`, and `src/app/layout.tsx` sets this variable with the only `dangerouslySetInnerHTML` of the project:

```tsx
<script nonce={(await headers()).get("x-nonce") ?? undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "window.__nonce__=document.currentScript.nonce" }} />
```

> [!NOTE]
> This makes the nonce readable by a script, while browsers hide the attribute `nonce` on purpose. A script that already runs gains nothing. An injection **without** script, by CSS for example, still cannot read a JavaScript variable.

### uqr

Encodes a text as a QR code and returns an SVG. It runs on the server, for the TOTP secret. From `src/server/actions.ts`:

```ts
const drawing = renderSVG(secretAddress(secret, me.email ?? "Hertz"), { border: 1 });
```

Many applications call an online service for this, and give it the secret of the second factor in a URL. Here it never leaves the server, except towards its owner.

```js run
import { renderUnicodeCompact } from "uqr";
console.log(renderUnicodeCompact("otpauth://totp/Hertz:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Hertz"));
```

### Reviewing a dependency

| Question | Command |
|---|---|
| What does it bring with it? | `npm ls --all <name>` |
| Does it run a script at the installation? | `npm query ":attr(scripts, [postinstall])"` |
| Was it published by a verifiable build? | `npm audit signatures` |
| Which flaws are published? | `npm audit --omit=dev` |
| What is really in the archive? | `npm pack <name>`, then read it. The repository on GitHub proves nothing about the archive |

`package-lock.json` fixes the version and the SHA-512 of each archive. It protects against a **changed** archive, not against a version that was malicious from the start. So an update deserves a look at the difference, and a few days of delay when it does not fix a flaw.

Related: [React](13-react.md) · [Node.js](03-nodejs.md#supply-chain) · [Tailwind CSS](14-tailwind-css.md) · [Tech stack](../04-tech-stack.md)
