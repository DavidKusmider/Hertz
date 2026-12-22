---
title: TypeScript
date: 2026-12-22
tags: [hertz, tech-stack, language]
aliases: [tsc, Type checking, Type erasure]
---

![TypeScript](../assets/banners/tech/typescript.svg)

# TypeScript

[TypeScript](https://www.typescriptlang.org/) is JavaScript with **types**: you write that `groupId` is a text, and a mistake is found before the code runs. Hertz is written in TypeScript from the encryption to the database.

## Two paths that never meet

![tsc checks the types and writes nothing. SWC or Node.js removes the types and checks nothing](../assets/diagrams/tech/typescript.svg)

<details>
<summary>The same paths in Mermaid</summary>

```mermaid
flowchart LR
    A["source<br/>.ts, .tsx"] --> B["tsc --noEmit<br/>checks, writes nothing"] --> E["error, or exit 0"]
    A --> C["SWC (Next.js)<br/>strip-types (Node.js)<br/>erases, checks nothing"] --> D["JavaScript"]
```

</details>

The important idea: types exist only **before** the program runs.

1. `tsc` reads the whole project and reports the mistakes. It writes nothing.
2. Another tool removes the types.
3. What runs is plain JavaScript. It checks nothing by itself.

So the types protect against **our** mistakes. They do not protect against an attacker, who sends what they want to the server.

## In Hertz

**A missing translation stops the build.** The English text is the key of the French dictionary. From `src/i18n/index.ts`:

```ts
/** The English text is the key, so a missing translation is a build error. */
export type Text = keyof typeof fr;
```

**An error cannot be forgotten.** Each action returns either an error or its data. From `src/server/actions.ts`:

```ts
export type Result<T = object> = ({ error: null } & T) | { error: Text };
```

**What comes from outside is checked while the program runs.** From `src/server/files.ts`:

```ts
export const isId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
```

Check it yourself with `npm run typecheck`.

## More technical

[TypeScript](https://www.typescriptlang.org/) 6 is a static, structural and **erased** type system on top of JavaScript. `tsc --noEmit` checks. Something else (the SWC compiler of Next.js, or Node.js itself) removes the types and produces the code that runs. No type exists at run time, and this is the point that matters for security.

### What runs which path

`next build` runs both paths, and a type error stops the build of the image. `node socket.js` runs the second one only: `npm run typecheck` is the guard there.

### The settings that count

From `tsconfig.json`:

| Setting | Effect |
|---|---|
| `strict` | `null` is a type of its own, `any` is never implicit, function parameters are contravariant |
| `isolatedModules` | Each file must be erasable alone, as SWC and Node.js see it |
| `allowImportingTsExtensions` | Accepts `./core/db.ts`, the form that Node.js requires |
| `noEmit` | `tsc` is a checker, never the compiler |
| `skipLibCheck` | The `.d.ts` files of the packages are trusted |

`include` names `src`, `tools` and the files of the root. A second copy of the project inside the folder is therefore not compiled with it.

### Types used as a guard

**A closed set of texts.** The English text is the key of the French dictionary. From `src/i18n/index.ts`:

```ts
/** The English text is the key, so a missing translation is a build error. */
export type Text = keyof typeof fr;
```

A side effect is useful for security: an action can only return an error that is in this set. The message of an exception, with a table name or a path in it, does not type-check as `Text`, and goes to the log instead.

**A discriminated union.** From `src/server/actions.ts`:

```ts
export type Result<T = object> = ({ error: null } & T) | { error: Text };
```

The data can only be read after `result.error === null`. The compiler refuses to forget the failure.

**A type predicate, tied to a real check.** From `src/server/files.ts`:

```ts
export const isId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
```

`value is string` narrows the type **because** the expression ran. This is the correct way to cross a trust boundary.

### The trust boundary

> [!CAUTION]
> `sendMessage(groupId: string, …)` does not mean that `groupId` is a string. A server action is an HTTP endpoint, and the client decides what it sends: a number, an array, an object with a surprising `toString`.

So every action starts with checks at run time. From `src/server/actions.ts`:

```ts
if (!isId(groupId) || typeof content !== "string" || content.length > MAX_CONTENT || (fileId !== null && !isId(fileId)) || (answers !== null && !isId(answers))) return FAILED;
```

Without `typeof content !== "string"`, an object `{ length: 1 }` would pass the size check.

| Source of data | Real type | Where it is checked |
|---|---|---|
| Arguments of an action | `unknown` | First lines of each action |
| `FormData` | `string`, `File` or `null` | `field()` in `src/server/authActions.ts` |
| JSON of an OAuth service | `any` | `comeBack()` in `src/server/oauth.ts` |
| Decrypted body of a message | Written by **another user** | `toBody()` in `src/utils/body.ts` |
| Rows of PostgreSQL | What the query returns | Constraints of the database. `rows<T>()` is an assertion, not a check |

The fourth line is easy to forget. End-to-end encryption authenticates the author, it does not make the content safe: a member can encrypt and sign a malformed body.

### Where the type system is unsound

- `as T` is an assertion. It compiles to nothing.
- `any` disables the checks and spreads through assignments. Hertz has it at two entrances, the OAuth answers and `toBody()`, where each field is then tested by hand.
- `array[i]` has the type `T`, not `T | undefined`, unless `noUncheckedIndexedAccess` is on. It is off here.
- `JSON.parse` returns `any`.

### Verify

```bash
npm run typecheck
```

And the proof that the types are gone:

```js run
import { stripTypeScriptTypes } from "node:module";

const source = "const size = (text: string): number => text.length;";
console.log(stripTypeScriptTypes(source));
const size = new Function(`${stripTypeScriptTypes(source)}; return size;`)();
console.log("size({ length: -1 }) =", size({ length: -1 }));
```

The annotation is replaced by spaces, and the function accepts an object.

Related: [Node.js](03-nodejs.md) · [Next.js](05-nextjs.md) · [ESLint](18-eslint.md) · [Languages](../09-languages.md)
