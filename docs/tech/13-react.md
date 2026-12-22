---
title: React
date: 2026-12-22
tags: [hertz, tech-stack, interface, react]
aliases: [Hooks, Components, JSX, Reconciliation]
---

![React](../assets/banners/tech/react.svg)

# React

[React](https://react.dev/) builds the interface. You describe what the screen should look like for a given **state**, and React changes the page when the state changes.

## Render, compare, commit

![An event changes the state, the component runs again, the trees are compared, and the DOM receives the difference](../assets/diagrams/tech/react.svg)

<details>
<summary>The same cycle in Mermaid</summary>

```mermaid
flowchart LR
    E["event<br/>click, socket"] --> S["setState<br/>queued, batched"] --> R["render<br/>pure, can be interrupted"] --> D["reconciliation<br/>type and key"] --> C["commit<br/>synchronous DOM changes"] --> F["effects"]
    F -.-> S
```

</details>

1. Something happens: a click, or a message that arrives.
2. The state changes, always as a **new** value.
3. React runs the component again and gets a new description of the screen.
4. It compares it with the last one, and touches only what is different.

This is why a new message does not redraw the whole conversation.

## In Hertz

**One place for the live data.** `HertzProvider.tsx` holds the conversations, the friends and the people online. The components read from it.

**A text stays a text.** If somebody sends `<img src=x onerror=…>`, React displays these characters and does not run them. This protection against **XSS** counts double here: the messages are encrypted, so the server cannot filter them. The browser is the only place where it can be done.

**The forms work before the scripts are loaded.** The sign-in is a real HTML form, which React then makes nicer. From `src/app/components/auth/AuthForm.tsx`:

```tsx
const [state, formAction] = useActionState(action, {});
```

## More technical

[React](https://react.dev/) 19 computes a tree of elements from a state, compares it with the previous one, and applies the difference to the DOM. For Hertz it has two roles: the interface, and the **output encoding** of texts written by other people, which the server cannot inspect.

### Rules of the cycle

- **Render** calls the functions. It must be pure: React may run it twice, or drop the result.
- **Reconciliation** compares by position, type and `key`. A different type unmounts the whole subtree, with its state.
- **Commit** changes the DOM, then runs the effects.

### XSS: what React covers

| Sink | Covered |
|---|---|
| `{text}` as a child | Yes: `textContent`, never parsed as HTML |
| `{text}` in an attribute | Yes, as a value |
| `href={url}` with `javascript:` | React 19 blocks this scheme. `data:` and external addresses stay possible |
| `dangerouslySetInnerHTML` | **No.** Used once in Hertz, for a constant in `src/app/layout.tsx` |
| `style={{…}}` | Properties only, but a value can contain `url(…)`. The CSP limits where it can load from |
| `ref.current.innerHTML`, third-party code | **No** |

A message of another member arrives encrypted: no filter of the server can see an injection. The defence is therefore entirely in the browser: `toBody()` checks the types, React encodes, and the CSP stops what would still pass. The test "HTML stays text" sends one through the whole chain.

> [!WARNING]
> An XSS is worse here than in an ordinary application. The cookie is safe, but the script runs in the origin that holds the keys: it can decrypt the history and sign messages. See [A handle, not the bytes](10-web-crypto.md#a-handle-not-the-bytes).

### The code: one place for the live data

`HertzProvider` holds the lists, the socket and the identity. From `src/app/components/shell/HertzProvider.tsx`:

```tsx
connection.on("presence", (id: string, isOnline: boolean) => setSnapshot((current) => ({
  ...current, online: isOnline ? Array.from(new Set([...current.online, id])) : current.online.filter((other) => other !== id),
})));
```

The functional form of `setSnapshot` matters. Two events can arrive before the next render, and `current` includes the first one. A closure over `snapshot` would lose it. The object is new, because React compares references with `Object.is`.

The decrypted texts are in a `useRef`: a `Map` of promises, indexed by the public keys, the identifier and the ciphertext. The key contains the **public key of the author**, so a changed key verifies the signature again.

### Effects and races

An effect opens a resource and returns the function that closes it:

```tsx
return () => {
  clearTimeout(reloadTimer);
  …
  connection.disconnect();
};
```

An asynchronous result can arrive after the person has opened another conversation. The effects of Hertz have a local variable `stale`, set by the cleanup, and ignore a late answer. Without it, the texts of one conversation could be displayed in another one: a confidentiality error, not only a visual one.

### Forms without JavaScript

From `src/app/components/auth/AuthForm.tsx`:

```tsx
const [state, formAction] = useActionState(action, {});
```

The HTML contains a real `<form method="post">` with the identifier of the action. The sign-in works before the hydration, and with scripts disabled. The `POST` goes through the same checks: see [Server actions](05-nextjs.md#server-actions-are-endpoints).

### Verify

What the encoding does, without a browser. Save this as `try-react.mjs`:

```js run
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const evil = `<img src=x onerror="alert(1)">`;
console.log("child:    ", renderToStaticMarkup(h("p", null, evil)));
console.log("attribute:", renderToStaticMarkup(h("p", { title: `" onclick="alert(1)` })));
console.log("href:     ", renderToStaticMarkup(h("a", { href: "javascript:alert(1)" }, "link")));
console.log("raw:      ", renderToStaticMarkup(h("p", { dangerouslySetInnerHTML: { __html: evil } })));
```

Only the last line contains an element that would run.

Every raw HTML sink of the project:

```bash
grep -rnE "dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML" src
```

### Details that matter

- **`key`** must identify the item. With the index, the state of a deleted message moves to its neighbour.
- **Server and client must render the same HTML.** A date in the local time zone or a random number produces a hydration error, and React renders the subtree again.
- **Context** renders every consumer when its value changes. `useMemo` keeps the value stable while nothing has changed.

Related: [Next.js](05-nextjs.md) · [TypeScript](04-typescript.md) · [Headless UI](15-headless-ui.md) · [socket.io](06-socket-io.md)
