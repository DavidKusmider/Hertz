---
title: React
date: 2026-12-22
tags: [hertz, tech-stack, ui, javascript]
---

![React](../assets/banners/tech/react.svg)

# React

[React](https://react.dev/) builds the screen from **components**: functions that receive values and return what must be shown. Hertz uses version 19.3.

## The idea

You never write "add a line to the list". You change the state, and describe the screen for that state. React finds the difference.

![An event changes the state, the component runs again, React compares, and touches only what is different](../assets/diagrams/tech/react.svg)

The same circle in Mermaid:

```mermaid
flowchart LR
    E["Event<br/>click, socket"] --> S["State"] --> R["Render"] --> C["Compare"] --> P["Page"]
    P -.->|"next click"| E
```

| Tool | Meaning | Example in Hertz |
|---|---|---|
| `useState` | A value that redraws the component when it changes | The recorded seconds of a voice message |
| `useEffect` | Something outside of React: a socket, a timer | The [socket.io](socket-io.md) connection |
| `useRef` | A value that does not redraw anything | The messages already decrypted |
| `useMemo` | A result that is kept until its inputs change | The people, sorted by identifier |
| Context | A value for every component below | `useHertz()`, `useT()` |

## In Hertz: one place for the live data

`HertzProvider` holds the lists, the connection and the key of the person. Every component below reads them with `useHertz()`. From `src/app/components/shell/HertzProvider.tsx`:

```tsx
const HertzContext = createContext<Hertz | null>(null);
export const useHertz = () => {
  const value = useContext(HertzContext);
  if (!value) throw new Error("useHertz is used outside of the app");
  return value;
};
```

An event of the socket changes the state, and every avatar, list and counter follows:

```tsx
connection.on("presence", (id: string, isOnline: boolean) => setSnapshot((current) => ({
  ...current, online: isOnline ? Array.from(new Set([...current.online, id])) : current.online.filter((other) => other !== id),
})));
```

The old object is never modified. `{ ...current }` makes a **new** one, and this is how React sees the change.

## In Hertz: an effect cleans up after itself

Whatever an effect opens, the function that it returns closes:

```tsx
return () => {
  clearTimeout(reloadTimer);
  …
  connection.disconnect();
};
```

## In Hertz: forms that work without scripts

`useActionState` links a form to a [server action](nextjs.md). The sign-in form is a real HTML form: it works even before the scripts are loaded. From `src/app/components/auth/AuthForm.tsx`:

```tsx
const [state, formAction] = useActionState(action, {});
```

## Try it yourself

A copy of the main idea in 15 lines, without React. Save it as `try-react.mjs`:

```js run
let state;
let draw;
const useState = (first) => {
  state ??= first;
  return [state, (next) => {
    state = next;
    draw();
  }];
};

let press;
function Counter() {
  const [count, setCount] = useState(0);
  press = () => setCount(count + 1);
  return `You have pressed ${count} times`;
}

let before = "";
draw = () => {
  const after = Counter(); // the function runs again
  if (after !== before) console.log(after); // and only a difference is shown
  before = after;
};
draw();
press();
press();
```

## Traps

- **A list needs a `key`** that belongs to the item, such as its identifier. With the position, React mixes the items when one is deleted.
- **An answer that comes too late.** The person may have opened another conversation in the meantime. The effects of Hertz use a variable `stale` to ignore it.
- **`{text}` is always safe.** React writes it as text, so a message with HTML inside cannot do anything. `dangerouslySetInnerHTML` is used once, for a fixed script.

Related: [Next.js](nextjs.md) · [TypeScript](typescript.md) · [Headless UI](headless-ui.md) · [socket.io](socket-io.md)
