---
title: Audio and canvas
date: 2026-12-22
tags: [hertz, tech-stack, browser, audio]
aliases: [MediaRecorder, Web Audio, Canvas, Voice messages]
---

![Audio and canvas](../assets/banners/tech/web-audio.svg)

# Audio and canvas

Voice messages and the wave of the home page need **no library**. The browser already knows how to record, measure and draw.

| Part of the browser | Job in Hertz |
|---|---|
| `getUserMedia` | Asks for the microphone |
| `MediaRecorder` | Compresses the voice into a file |
| `AudioContext`, `AnalyserNode` | Measures the loudness, for the wave |
| `OfflineAudioContext` | Decodes a voice message before it plays |
| `canvas` | Draws the wave of the home page |

## A voice message

![The microphone feeds a recorder, which makes the file, and an analyser, which gives the wave. The file is encrypted before it leaves](../assets/diagrams/tech/web-audio.svg)

The same steps in Mermaid:

```mermaid
flowchart LR
    M["getUserMedia"] --> R["MediaRecorder<br/>AAC or Opus"] --> E["AES-256-GCM"] --> S["Server"]
    M --> A["AnalyserNode<br/>every 80 ms"] --> B["48 bars"]
```

From `src/app/(app)/conversations/[conversationId]/components/Recorder.tsx`:

```ts
const analyser = context.createAnalyser();
context.createMediaStreamSource(stream).connect(analyser);
```

Every 80 milliseconds, the loudest moment is kept:

```ts
analyser.getByteTimeDomainData(samples);
all.push(samples.reduce((top, value) => Math.max(top, Math.abs(value - 128)), 0) / 128);
```

The value 128 is silence: the wave goes up and down around it.

## One format does not fit all

Browsers do not record the same formats. Hertz tries them in order:

```ts
/** AAC first: every browser can play it. Then what the others can record. */
const FORMATS = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", ""];
```

A recorded file does not say how long it is, and some browsers then refuse to jump in it. `src/utils/sound.ts` decodes the whole sound first, and gives the player a plain WAV file in memory.

## The wave of the home page

`src/app/components/home/useWave.ts` draws on a `canvas`, again before each image of the screen. Each letter of your text is one swing, and its code gives the height:

```ts
const loudness = 0.25 + ((message.charCodeAt(index) * 37) % 64) / 85;
```

The drawing stops when the wave leaves the screen, and does not move for somebody who prefers less motion.

## Try it yourself

Paste this in the console of an HTTPS page, accept the microphone, and speak:

```js
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const context = new AudioContext();
const analyser = context.createAnalyser();
context.createMediaStreamSource(stream).connect(analyser);
const samples = new Uint8Array(analyser.fftSize);
const timer = setInterval(() => {
  analyser.getByteTimeDomainData(samples);
  console.log("█".repeat(Math.max(...samples) - 128));
}, 100);
setTimeout(() => {
  clearInterval(timer);
  stream.getTracks().forEach((track) => track.stop());
}, 5000);
```

## Traps

- **Stop the tracks.** Without `track.stop()`, the browser keeps showing that the microphone is on.
- **A sound cannot start by itself.** The browser wants a click first.
- **The microphone needs HTTPS**, and the header `Permissions-Policy` must allow it: see `next.config.mjs`.

Related: [Web Crypto](web-crypto.md) · [React](react.md) · [Features](../02-features.md)
