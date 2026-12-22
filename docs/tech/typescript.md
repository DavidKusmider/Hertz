---
title: TypeScript
date: 2026-12-22
tags: [hertz, tech-stack, language, javascript]
---

![TypeScript](../assets/banners/tech/typescript.svg)

# TypeScript

[TypeScript](https://www.typescriptlang.org/) is JavaScript with **types**: what a function expects, and what it returns. Hertz uses version 6.0, in `strict` mode.

## The idea

A mistake is found while you write, not when somebody clicks. The types are then removed: the browser only receives JavaScript.

![The types are checked by tsc, removed by Next.js or Node.js, and plain JavaScript runs](../assets/diagrams/tech/typescript.svg)

The same steps in Mermaid:

```mermaid
flowchart LR
    A["Your code<br/>.ts, .tsx"] --> B["tsc --noEmit<br/>checks"]
    A --> C["Next.js or Node.js<br/>removes the types"] --> D["JavaScript"]
```

## In Hertz: a missing translation is an error

The English texts are the keys of the French ones. From `src/i18n/index.ts`:

```ts
/** The English text is the key, so a missing translation is a build error. */
export type Text = keyof typeof fr;
```

`t("Send")` is accepted because the key exists. `t("Snd")` does not compile. See [Languages](../09-languages.md).

## In Hertz: an answer is a success or an error

From `src/server/actions.ts`:

```ts
export type Result<T = object> = ({ error: null } & T) | { error: Text };
```

After `if (result.error === null)`, TypeScript knows that the data is there. Before it, reading the data is refused. Nobody can forget to look at the error.

## In Hertz: one description, two sides

`src/types.ts` describes a message, a person or a conversation once. The queries of the server and the components of the browser use the same file.

## Try it yourself

Change a text in a component, `t("Friends")` to `t("Freinds")` for example, then:

```bash
npm run typecheck
```

The answer gives the file, the line, and the reason.

## Traps

> [!WARNING]
> **Types are not checks.** They have disappeared when the program runs. A value that comes from outside, such as a request or a file, can be anything. This is why the actions test each one, with `isId` for example.

- `as` tells TypeScript to believe you. It checks nothing.
- `any` switches the checks off. Hertz only uses it for the answers of the sign-in services.

Related: [Node.js](nodejs.md) · [Next.js](nextjs.md) · [ESLint](eslint.md) · [Languages](../09-languages.md)
