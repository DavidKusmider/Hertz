---
title: Small libraries
date: 2026-12-22
tags: [hertz, tech-stack, ui]
aliases: [clsx, react-icons, react-hot-toast, uqr]
---

![Small libraries](../assets/banners/tech/small-libraries.svg)

# Small libraries

Four packages do one thing each. They are easy to read, and easy to replace.

![clsx joins class names, react-icons draws, react-hot-toast tells, uqr draws a QR code](../assets/diagrams/tech/small-libraries.svg)

The same list in Mermaid:

```mermaid
flowchart TB
    H["Hertz"] --> A["clsx 2.1<br/>class names"]
    H --> B["react-icons 5.7<br/>icons"]
    H --> C["react-hot-toast 2.6<br/>short messages"]
    H --> D["uqr 0.1<br/>QR codes"]
```

## clsx

Joins class names, and leaves out the ones whose condition is false:

```js run
import clsx from "clsx";
const isMine = true, isDeleted = false;
console.log(clsx("bubble", isMine && "bg-sky-bubble", isDeleted && "italic"));
```

## react-icons

Thousands of icons, each one a React component. Only those that are imported go into the page. Hertz takes them from two families: `react-icons/hi2` (Heroicons) for the interface, and `react-icons/fa6` for the logos of the sign-in services.

```tsx
<HiXMark size={24} aria-hidden="true" />
```

`aria-hidden`: the icon is a decoration. The button around it has the name.

## react-hot-toast

A short message that goes away by itself. From `src/app/components/shell/HertzProvider.tsx`:

```tsx
toast.error(t(result.error));
```

`useAction` calls a server action and shows its error, so no component repeats it. The library writes its styles from a script, so it needs the *nonce* of the page: `src/app/layout.tsx` gives it.

## uqr

Draws a QR code as an SVG, without a canvas and without a browser. The server uses it for the two-factor sign-in. From `src/server/actions.ts`:

```ts
const drawing = renderSVG(secretAddress(secret, me.email ?? "Hertz"), { border: 1 });
```

The secret is never sent to an outside service that draws codes. Try it:

```js run
import { renderUnicodeCompact } from "uqr";
console.log(renderUnicodeCompact("https://localhost"));
```

## Before you add a package

| Question | Why |
|---|---|
| Can 20 lines do it? | Those lines never need an update |
| How many packages does it bring? | Each one can have a flaw |
| Is it still maintained? | `npm audit` only knows the flaws already found |

Related subject: the version of each package is fixed in `package-lock.json`, and `npm ci` installs exactly these.

Related: [React](react.md) · [Tailwind CSS](tailwind-css.md) · [Tech stack](../04-tech-stack.md)
