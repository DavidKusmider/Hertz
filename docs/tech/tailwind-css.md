---
title: Tailwind CSS
date: 2026-12-22
tags: [hertz, tech-stack, css, design]
aliases: [Theme, Colours]
---

![Tailwind CSS](../assets/banners/tech/tailwind-css.svg)

# Tailwind CSS

[Tailwind CSS](https://tailwindcss.com/) gives one small class for each rule of CSS: `flex`, `p-5`, `rounded-control`. Hertz uses version 3.4, with PostCSS and Autoprefixer.

## The idea

You write the look where you write the element. The build reads the code, and keeps only the classes that it finds.

![A class in the code becomes one CSS rule, which points to a variable, whose value depends on the theme](../assets/diagrams/tech/tailwind-css.svg)

The same way in Mermaid:

```mermaid
flowchart LR
    A["className<br/>bg-surface p-5"] --> B["Tailwind<br/>reads src/app"] --> C["CSS<br/>one rule per class"]
    C --> D["theme.css<br/>--surface"]
    D --> E["day #ffffff"]
    D --> F["night #211235"]
```

## In Hertz: names, not colours

Tailwind only knows **names**. From `tailwind.config.ts`:

```ts
// Only names: the values live in src/app/theme.css.
const names = [
  "page", "surface", "raised", "line", "ink", "muted", "sky", "sky-bubble",
  "signal", "signal-strong", "on-signal", "needle", "veil",
];
```

The values are CSS variables. From `src/app/theme.css`:

```css
--page: light-dark(#f5f0fb, #140922);
--surface: light-dark(#ffffff, #211235);
```

`light-dark(day, night)` is plain CSS: the browser chooses. A theme or a look changes the variables, and no component knows about it.

## In Hertz: three files

| File | Content |
|---|---|
| `src/app/theme.css` | The colours, letters and shapes of each look |
| `src/app/globals.css` | The few parts that come back everywhere: `.btn`, `.field`, `.icon-btn` |
| `src/app/motion.css` | Every animation, and what happens when a person prefers less motion |

A dozen classes that always come together become one, with `@apply`. From `src/app/globals.css`:

```css
.btn {
  @apply inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold;
```

## Read a class

| Class | Meaning |
|---|---|
| `md:hidden` | Hidden from 768 pixels wide: only on a phone |
| `hover:scale-110` | 10 % larger under the pointer |
| `!px-3` | Wins over another padding |
| `min-w-0` | Allowed to become narrower than its text |

## Try it yourself

In `src/app/theme.css`, in the block `[data-look="ultraviolet"]`, change `--signal` to `light-dark(#0a7d4f, #6ef2b0)`. Every button, link and focus ring turns green.

## Traps

- **A class must be written in full.** Tailwind reads the text of the files: `"bg-" + name` gives nothing.
- **Two classes for the same rule**: the order in the CSS wins, not the order in `className`. Use `!` when it matters.

Related: [Headless UI](headless-ui.md) · [React](react.md) · [Features](../02-features.md)
