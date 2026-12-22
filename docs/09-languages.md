---
title: Languages
date: 2026-12-22
tags: [hertz, i18n, french]
aliases: [Internationalisation, i18n]
---

![Languages](assets/banners/09-languages.svg)

# Languages

Hertz speaks English and French.

## How the language is chosen

![The button first, then the browser, then English](assets/diagrams/language.svg)

<details>
<summary>The same steps in Mermaid</summary>

```mermaid
flowchart LR
    R(["A page is asked"]) --> C{"cookie lang?"}
    C -->|"en or fr"| L["This language"]
    C -->|no| H{"Accept-Language<br/>starts with fr?"}
    H -->|yes| F["French"]
    H -->|no| E["English"]
```

</details>

`getLang()` in `src/i18n/server.ts` decides on the server. The button writes the cookie `lang`, for one year. The emails use the language of the sign-up.

## The English text is the key

```ts
t("Reply to {name}", { name: "Ada" })
```

- In English, `t()` returns its own key.
- In French, it looks the key up in `src/i18n/fr.ts`.
- `{name}` is replaced by the value.

A key that does not exist in `fr.ts` is a **TypeScript error**, so a build with a missing translation stops.

## Add a text

1. Use it in a component: `t("Copy the link")`.
2. Add the line to `src/i18n/fr.ts`:

   ```ts
   "Copy the link": "Copier le lien",
   ```

3. Check:

   ```bash
   npm run typecheck
   ```

In a component of the browser, `useT()` from `src/i18n/client.tsx` gives `t`. On the server, `getT()` from `src/i18n/server.ts` does.

## The long pages

The home page and the security docs keep their texts in files named `content.ts`, next to the page. Each one has an English version `en`, and a French one of the same type. A part that is missing in French is a TypeScript error too.

## Add a language

1. Add its code to `Lang` in `src/i18n/index.ts`.
2. Copy `src/i18n/fr.ts` and translate the right side.
3. Choose it in `getLang()` and `getDictionary()` in `src/i18n/server.ts`. For the emails, change both files of `supabase/templates/`.
4. Give `src/app/components/ui/LangButton.tsx` more than two choices.
5. Add the language to each `content.ts`. TypeScript shows what is missing.

> [!NOTE]
> The 12 words stay in English in every language: they come from the English list of BIP-39.

Related: [Features](02-features.md) · [Emails](10-emails.md) · [Testing](13-testing.md)
