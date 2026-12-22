---
title: ESLint
date: 2026-12-22
tags: [hertz, tech-stack, quality, static-analysis]
aliases: [Linter, Code quality, SAST]
---

![ESLint](../assets/banners/tech/eslint.svg)

# ESLint

[ESLint](https://eslint.org/) reads the code and reports suspicious patterns, without running it. TypeScript finds wrong types, ESLint finds bad habits.

## From the source to a report

![The parser makes a syntax tree, each rule subscribes to types of nodes, and a report gives the file, the line and the rule](../assets/diagrams/tech/eslint.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    A["source"] --> B["parser<br/>tree and scopes"] --> C["traversal<br/>rules visit the nodes"] --> D["report<br/>file, line, rule"]
    C -.-> E["fix: a new range of text"]
```

</details>

1. The code becomes a **tree**: a call, its name, its arguments.
2. Each rule looks at the parts that it knows.
3. When something is wrong, it reports the file, the line and the reason.

## In Hertz

The configuration is short: the rules made for Next.js and React, in `eslint.config.mjs`. The most useful one checks the *effects* of React. It finds a component that keeps using an **old** value, for example an old list of members when it encrypts a message.

```bash
npm run lint
```

No output means that everything is fine. ESLint is not a security scanner: it looks at one file at a time and does not follow a value from one file to another.

## More technical

[ESLint](https://eslint.org/) 9 is a static analyser that works on the syntax tree of one file at a time. It finds patterns. It has no model of the data flow between files, so it is **not** a security scanner: this page says what it covers here, and what it does not.

### Visitors and scopes

A rule is an object of *visitors*: `CallExpression(node) { … }` runs for each call of the file. The scope analysis tells which declaration a name refers to.

### In Hertz

The whole configuration is `eslint.config.mjs`, in the flat format:

```js
import next from "eslint-config-next/core-web-vitals";
```

| Origin | Rules that matter here |
|---|---|
| `react-hooks` | `rules-of-hooks`, `exhaustive-deps` |
| `@next/next` | No plain `<script>` that blocks, no `<a>` for an internal page |
| `jsx-a11y` | Names and roles of the elements |

```js
{ ignores: ["*/", "!src/", "!tests/", "!tools/", "next-env.d.ts"] },
```

The folders are an allow list: a build or a second copy of the project inside this one is not analysed.

`exhaustive-deps` is the most useful rule for a security review. An effect that forgets a dependency keeps an **old** closure: an old key, an old list of members. A message could then be encrypted for a member who has just left.

### What each tool finds

| Flaw | [TypeScript](04-typescript.md) | ESLint | Tests | Needs something else |
|---|---|---|---|---|
| Missing argument, wrong type | Yes | No | Partly | |
| Stale closure in an effect | No | Yes | Rarely | |
| Unchecked argument of an action | No | No | Yes, if somebody wrote the test | Semgrep, with a rule of your own |
| SQL built by concatenation | No | No | No | CodeQL or Semgrep: they follow the data |
| Secret in the repository | No | No | No | Gitleaks, on the whole history |
| Flaw in a dependency | No | No | No | `npm audit`, OSV |

> [!NOTE]
> None of the tools of the last column runs in this repository today. GitHub offers CodeQL and secret scanning for public repositories, without a cost.

### Verify

```bash
npm run lint
```

No output and the exit code 0 mean no finding. A rule of your own takes a few lines. This one finds a template with a value in a call to `query`. Save it as `try-rule.mjs`:

```js run
import { Linter } from "eslint";

const noTemplateInQuery = {
  create: (context) => ({
    CallExpression(node) {
      const [first] = node.arguments;
      if (node.callee.property?.name === "query" && first?.type === "TemplateLiteral" && first.expressions.length) {
        context.report({ node: first, message: "SQL with a value inside: use $1." });
      }
    },
  }),
};
const code = "pool.query(`select * from users where id = ${id}`);\npool.query('select * from users where id = $1', [id]);";
const found = new Linter().verify(code, [{ plugins: { own: { rules: { sql: noTemplateInQuery } } }, rules: { "own/sql": "error" } }]);
found.forEach(({ line, column, message }) => console.log(`${line}:${column} ${message}`));
```

It also shows the limit: `const text = "…" + id; pool.query(text)` passes. To see it, a tool must follow the value.

### Details that matter

- **A disabled rule needs its reason** next to it, as in `eslint.config.mjs`. Otherwise nobody dares to enable it again.
- **The lint does not run in the build of the image.** `next build` checks the types only.

Related: [TypeScript](04-typescript.md) · [Playwright](19-playwright.md) · [React](13-react.md)
