---
title: Headless UI
date: 2026-12-22
tags: [hertz, tech-stack, interface, accessibility]
aliases: [Dialogs, Transitions, Focus trap, Accessibility]
---

![Headless UI](../assets/banners/tech/headless-ui.svg)

# Headless UI

[Headless UI](https://headlessui.com/) gives the **behaviour** of the windows that open above the page, without any style. Hertz brings the look.

## The contract of a modal dialog

![Tab goes round inside the dialog, Escape closes it, and the focus returns to the button that opened it](../assets/diagrams/tech/headless-ui.svg)

<details>
<summary>The same states in Mermaid</summary>

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: click. The active element is remembered
    Open --> Open: Tab and Shift+Tab, inside only
    Open --> Closing: Escape, or a press outside
    Closing --> Closed: end of the transition, afterLeave
    Closed --> [*]: the focus returns to the remembered element
```

</details>

A window looks simple, but it has to do a lot:

- the page behind can no longer be clicked;
- the **Tab** key stays inside the window;
- **Escape** closes it, and the keyboard goes back to the button that opened it;
- a screen reader announces it, with its title.

Without this, somebody who uses the keyboard gets lost behind the window.

## In Hertz

One component, `src/app/components/ui/Modal.tsx`, is used by every window. It also adds the animation: the window stays in the page until the end of its exit, then disappears.

## More technical

[Headless UI](https://headlessui.com/) 2.2 implements the behaviour of the *WAI-ARIA* patterns, without any style. Hertz uses `Dialog` and `Transition`. A modal dialog is a small state machine about the focus, and most hand-written ones are wrong.

### The contract in detail

| Requirement | How it is done |
|---|---|
| Announced as a dialog | `role="dialog"`, `aria-modal="true"`, `aria-labelledby` on the `DialogTitle` |
| The page behind does not exist | `inert` on the siblings of the portal: no click, no focus, no screen reader |
| The focus stays inside | Two sentinels at the ends send it back |
| Nothing scrolls behind | `overflow: hidden` on the document, with the width of the scroll bar compensated |
| Rendered above everything | A *portal* at the end of `<body>`, out of any `overflow` or `z-index` of the parents |

### The code: one component

All the windows are `src/app/components/ui/Modal.tsx`:

```tsx
<Dialog className="relative z-50" onClose={onClose}>
```

`onClose` receives Escape and a press outside of the `DialogPanel`. The parent owns the state: a dialog that must not close (a sending in progress) can ignore the call.

```tsx
enter="ease-out duration-200" enterFrom={hidden} enterTo={shown}
leave="ease-in duration-150" leaveFrom={shown} leaveTo={hidden}
```

React removes an element at once. `Transition` delays the unmount until `transitionend`, then calls `afterLeave`. The group panel opens its next dialog only there: two open dialogs would fight for the focus.

### Why this belongs to security

- **Confirmation of a destructive action.** The focus starts on a known element, and a key pressed by reflex cannot reach the page behind.
- **Clickjacking** is the same subject from the outside: a page that puts Hertz in a transparent frame. The answers carry `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
- **The warning of a changed key** only protects if everybody perceives it, with a screen reader too. The state is written in words, never by a colour alone.

### Verify

With the keyboard only: open a group, then its settings.

1. **Tab** many times: the focus never leaves the panel.
2. **Escape**: it closes, and the button that opened it has the focus again.
3. In the developer tools, the element next to the portal has the attribute `inert` while the panel is open.

### Details that matter

- **An icon has no name.** Each button with only an icon has an `aria-label`. The [tests](19-playwright.md) look for the elements by role and name, so a missing one breaks a test.
- **`as={Fragment}`** adds no element: the child must accept a `ref` and a `className`.

Related: [React](13-react.md) · [Tailwind CSS](14-tailwind-css.md) · [Playwright](19-playwright.md)
