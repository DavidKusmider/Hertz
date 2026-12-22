---
title: Features
date: 2026-12-22
tags: [hertz, features]
---

![Features](assets/banners/02-features.svg)

# Features

```mermaid
mindmap
  root((Hertz))
    Conversations
      Direct chats
      Groups
      Voice messages
      Photos and files
      Shared content
    People
      Friend requests
      Signals of the keys
      Notifications
    Account
      Password or Google, GitHub, LinkedIn, Facebook
      Two-factor sign-in
      12 words
      Devices
    Look
      4 looks
      Light and dark
      English and French
```

## Conversations

![A group conversation with a photo and a reply](screenshots/chat.jpg)

| Feature | Details |
|---|---|
| Direct chat | Between two friends. "You can only write to friends. Send a request first." |
| Group | 2 to 50 people. Everybody who has finished their sign-up can be added, friend or not |
| Live | Messages, typing dots and online state arrive without reloading |
| Reply | The answered message is shown above. Its author gets a notification |
| React | 👍 ❤️ 😂 😮 😢 🎉, one reaction for each person and message. Reactions are encrypted too |
| Edit and delete | Your own messages. A deleted message leaves nothing: file, reactions and notifications go with it |
| Forward | To several conversations. The message is encrypted again for the new members. "Your name is shown, not the name of the first author." |
| Links | Addresses in a text can be clicked. Hertz loads no preview, because that would tell the site about you |
| New members | "New members can only read the messages sent after they join." |

Only one message shows its options at a time: opening the options of another one closes the first.

### Voice messages

Press the microphone, speak, listen to it, then send. A recording lasts five minutes at most.
The wave of the message is drawn from the recording. The sound, its length and its wave are encrypted like any other file.

### Photos and files

One file for each message, up to **10 MB**. The server learns the size of the file, not its name or its type.

> [!NOTE]
> A photo is sent as it is, with the details that the camera wrote in it, such as the place. The members of the conversation can read them. The server cannot.

### Search

The search runs **in the browser**, because the server cannot read the messages. "The search covers your 1000 latest messages." It ignores accents and capital letters.

### Messages that disappear

Each conversation has a timer: "Never", "After 1 hour", "After 1 day", "After 1 week" or "After 30 days".
It counts from the moment the message is sent, for the new messages only. Any member can change it.

## Groups

![The panel of a group: shared content, members and settings](screenshots/group.jpg)

Click the name of the conversation to open its panel. It has four parts:

1. **Shared here**: the photos, voice messages, files and links of the conversation, each kind on its own page and sorted by month. "Sorted on this device: the server cannot see what is shared."
2. **Members**, with their role.
3. **Signals**: "Each member has a signal, drawn from their key. If it changes, their key has changed."
4. **Settings**: the timer, leaving, deleting.

![The photos of a group, month by month](screenshots/photos.jpg)

"Customise the group" changes its name (80 characters), description (200), emoji, colour (6) and picture.
The roles are explained in [Administration](08-administration.md#roles-in-a-group).

![Customise a group](screenshots/customise.jpg)

> [!IMPORTANT]
> "The server can see the name, the description and the picture of a group. Your messages stay encrypted."

## Friends

![The friends page](screenshots/friends.jpg)

- Search a person by name, and send a request. They accept or refuse it.
- Each person has a **signal**, a wave drawn from their public key. Compare it in person or on a call.
- When the key of a friend changes, the conversation warns you, and shows the new code to compare.

## Notifications

Eight kinds: friend request, friend accepted, added to a group, named co-admin, reply, reaction, removed from a group, group deleted.

- Filters, and an "Unread" list.
- The words of a reply are decrypted on your device. The server does not know them.
- "Alerts on this device" shows alerts of the system: "When Hertz is open in another tab. They name the sender, never the message."
- A notification goes to the **history** 7 days after you read it, and stays there for one year.

## Account

![The profile page](screenshots/profile.jpg)

| Part of the profile | What it does |
|---|---|
| Picture and name | The browser makes a square WebP picture of 256 pixels |
| Look | One of the four looks |
| Two-factor sign-in | Optional. A code from an authenticator app at each sign-in |
| Password | "Password changed. Your other devices are signed out." |
| Signed-in devices | The list, and a button to sign each one out |
| Key of this device | "Log out and remove the key", for a shared computer |
| Delete my account | Your messages, files and friends are deleted for everyone |

## Looks

| Ultraviolet (default) | Phosphor |
|---|---|
| ![Home page in Ultraviolet](screenshots/home.jpg) | ![Phosphor look](screenshots/look-phosphor.jpg) |
| "Lilac and lime. The line glows." | "An old oscilloscope. A dot sweeps the screen." |

| Riso | Dusk |
|---|---|
| ![Riso look](screenshots/look-riso.jpg) | ![Dusk look](screenshots/look-dusk.jpg) |
| "A two-ink poster. The wave is made of bars." | "Late-night radio. The wave has echoes." |

Each look exists in light and in dark. The choice is kept in a cookie for one year.
Movement is calm when the system asks for less motion. The main buttons move a little; the menus, the icons and the security docs do not.

## On a phone

| Conversations | A conversation | A group |
|---|---|---|
| ![List on a phone](screenshots/mobile-list.jpg) | ![Conversation on a phone](screenshots/mobile-chat.jpg) | ![Group on a phone](screenshots/mobile-group.jpg) |

## The security docs of the site

The site explains its own encryption at <https://localhost/security>, with examples that compute in your browser.

| Page | Address | What you can do there |
|---|---|---|
| Overview | `/security` | Follow one message, and take its envelope apart |
| Asymmetric encryption | `/security/encryption` | RSA with a pencil, Diffie-Hellman, a speed test |
| HTTPS | `/security/https` | Who can read what, the TLS handshake, certificates |
| Signal and WhatsApp | `/security/signal` | Turn the Double Ratchet, and compare with Hertz |
| Hertz in depth | `/security/details` | Every exchange, algorithm, table and barrier |
| Private keys | `/security/keys` | Their life, where they are kept, what a thief finds |
| Protocol and libraries | `/security/protocol` | The exact format, the threat model, the weak points |

![RSA with small numbers](screenshots/docs-encryption.jpg)

Related: [Overview](01-overview.md) · [Encryption](07-encryption.md) · [Administration](08-administration.md) · [Languages](09-languages.md)
