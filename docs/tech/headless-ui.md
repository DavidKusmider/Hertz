---
title: Headless UI
date: 2026-12-22
tags: [hertz, tech-stack, ui, accessibility]
aliases: [Dialogs, Accessibility]
---

![Headless UI](../assets/banners/tech/headless-ui.svg)

# Headless UI

[Headless UI](https://headlessui.com/) gives components with a behaviour and **no look**. Hertz uses version 2.2 for its dialogs, side panels and their transitions.

## The idea

A dialog looks simple. Doing it well is not: the keyboard must stay inside, Escape must close it, and a screen reader must ignore the page behind.

![Tab goes round inside the dialog, Escape closes it, and the focus returns to the button that opened it](../assets/diagrams/tech/headless-ui.svg)

The same behaviour in Mermaid:

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: click on the button
    Open --> Open: Tab, round and round inside
    Open --> Closed: Escape, or a click outside
    Closed --> [*]: the focus returns to the button
```

## In Hertz: one component for every dialog

Every window of the application is `src/app/components/ui/Modal.tsx`: the group settings, a new conversation, a photo, a question before a deletion.

```tsx
<Dialog className="relative z-50" onClose={onClose}>
```

`onClose` is called for Escape and for a click outside. The title is read aloud when the dialog opens, because it is a `DialogTitle`:

```tsx
<DialogTitle className="display min-w-0 pt-2 text-xl">{title}</DialogTitle>
```

The same component has two forms: a card in the middle, or with `sheet` a panel that slides in from the right.

## In Hertz: a way in and a way out

A component that React removes disappears at once. `Transition` keeps it for the time of the animation:

```tsx
enter="ease-out duration-200" enterFrom={hidden} enterTo={shown}
leave="ease-in duration-150" leaveFrom={shown} leaveTo={hidden}
```

`afterLeave` runs when it has really gone. The group panel uses it to open the next dialog only then: two open dialogs would fight for the focus.

## Try it yourself

Open a group and its settings, then put the mouse away:

1. Press **Tab** many times: you never leave the panel.
2. Press **Escape**: it closes, and the button that opened it is selected again.

## Traps

- **Do not open a dialog from a dialog that is closing.** Wait for `afterLeave`.
- **An icon alone has no name.** Each button of Hertz with only an icon has an `aria-label`. The [tests](playwright.md) find the buttons by this name, so a missing one is noticed.

Related: [React](react.md) · [Tailwind CSS](tailwind-css.md) · [Playwright](playwright.md)
