---
title: ESLint
date: 2026-12-22
tags: [hertz, tech-stack, quality, developer]
aliases: [Lint]
---

![ESLint](../assets/banners/tech/eslint.svg)

# ESLint

[ESLint](https://eslint.org/) reads the code and points at habits that end badly. Hertz uses version 9, with the rules of [Next.js](nextjs.md) and [React](react.md).

## The idea

The code is never run. It becomes a tree, and each rule looks at the parts that it knows.

![A line of code becomes a tree, each rule looks at it, and the report gives the file, the line and the reason](../assets/diagrams/tech/eslint.svg)

The same steps in Mermaid:

```mermaid
flowchart LR
    A["Code"] --> B["Tree"] --> C["Rules"] --> D["Report<br/>file, line, why"]
```

## TypeScript or ESLint?

| | [TypeScript](typescript.md) | ESLint |
|---|---|---|
| Asks | Do these pieces fit together? | Is this a good idea? |
| Example | A number where a text is expected | An effect that forgets one of its values |

## In Hertz

From `eslint.config.mjs`:

```js
import next from "eslint-config-next/core-web-vitals";
```

This one line brings the rules for hooks, images, links and accessibility. A few are switched off, with the reason next to them:

```js
// These prepare the code for the React Compiler, which this project does not use.
"react-hooks/immutability": "off",
```

## The rule to know

`react-hooks/exhaustive-deps` finds an effect that uses a value and does not list it. The effect then keeps an **old** value, and the screen shows something of a minute ago. This is hard to find by hand.

## Try it yourself

Both checks, as before each commit:

```bash
npm run lint
```

```bash
npm run typecheck
```

No answer from the first means that everything is fine.

## Traps

- **A rule that is switched off for one line** needs its reason in a comment. Otherwise, nobody dares to remove it.
- **ESLint finds no error of logic.** For that, there are the [tests](playwright.md).

Related: [TypeScript](typescript.md) · [Playwright](playwright.md) · [React](react.md)
