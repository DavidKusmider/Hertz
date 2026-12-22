---
title: Audio and canvas
date: 2026-12-22
tags: [hertz, tech-stack, browser, audio]
aliases: [MediaRecorder, Web Audio, Voice messages, Canvas]
---

![Audio and canvas](../assets/banners/tech/web-audio.svg)

# Audio and canvas

Voice messages and the animated waves use what the browser already has: no library is needed.

## The path of a voice message

![The stream goes to a recorder, which makes the file, and to an analyser, which gives the levels. The file is encrypted before it leaves](../assets/diagrams/tech/web-audio.svg)

<details>
<summary>The same path in Mermaid</summary>

```mermaid
flowchart LR
    M["getUserMedia<br/>secure context, permission"] --> R["MediaRecorder<br/>AAC or Opus"] --> E["AES-256-GCM<br/>a key for this file"] --> S["POST /api/files<br/>opaque bytes"]
    M --> A["AnalyserNode<br/>every 80 ms"] --> B["48 peaks"] --> X["encrypted body<br/>key, iv, type, seconds, peaks"]
    E -.->|"key and iv"| X
```

</details>

1. The browser asks for your permission, then opens the microphone.
2. The sound goes two ways. A **recorder** makes a small file, and an **analyser** measures the volume to draw the wave.
3. When you press Send, the file is encrypted in the browser with a key of its own.
4. The server receives bytes that mean nothing to it. The key, the duration and the wave travel inside the encrypted message.

## In Hertz

- The recording is in `Recorder.tsx`, and the playback in `src/utils/sound.ts`.
- The microphone closes as soon as the recording ends, even after an error.
- The server refuses the camera and the location for the whole site: only the microphone can be asked for.
- The waves of the home page are drawn on a `canvas`. They stop when they leave the screen, and stay still if you asked your system for less motion.

> [!NOTE]
> The server does not hear the message, but it sees its **size**. So it can guess the duration.

## More technical

Voice messages and the drawn waves use four interfaces of the browser, and no library.

| Interface | Role in Hertz |
|---|---|
| `getUserMedia` | Permission, and a stream from the microphone |
| `MediaRecorder` | Compression to AAC or Opus, 32 kbit/s |
| `AudioContext`, `AnalyserNode` | Level of the signal during the recording |
| `OfflineAudioContext` | Decoding to PCM before the playback |

### Capture

From `src/app/(app)/conversations/[conversationId]/components/Recorder.tsx`:

```ts
analyser.getByteTimeDomainData(samples);
all.push(samples.reduce((top, value) => Math.max(top, Math.abs(value - 128)), 0) / 128);
```

`getByteTimeDomainData` gives the last 2048 samples as unsigned bytes, centred on 128. At 48 kHz they cover 43 ms, and the timer reads every 80 ms: the result is a drawing, not a measurement.

The peaks, the duration and the MIME type travel **inside the encrypted message**. The server stores bytes without a name or a type.

### Permission

`getUserMedia` needs a secure context, the consent of the person for this origin, and the header `Permissions-Policy`. From `next.config.mjs`:

```js
'Permissions-Policy': 'microphone=(self), camera=(), geolocation=(), payment=(), usb=(), display-capture=()',
```

`microphone=(self)` refuses it to any frame of another origin. The other features are off for everybody: an injected script cannot even ask for the camera.

`track.stop()` ends the capture and the indicator of the browser. The function `release` calls it on every way out, an error or a closed window included. A `MediaRecorder` that is only stopped leaves the microphone open.

### What the server learns

> [!IMPORTANT]
> The content is encrypted, the size is not. At a constant 32 kbit/s, 4 kB is about one second: the server knows **roughly how long** each voice message is, who sent it, to which group, and when. Padding the file to fixed sizes would hide it.

### Decoding a file that you do not control

The file comes from another member, and the server cannot inspect it. The audio decoder of the browser therefore reads hostile input. It is native code, with a history of serious flaws. The browser isolates it in a sandboxed process, and its updates are the protection.

`src/utils/sound.ts` decodes the whole sound, then builds a WAV file:

```ts
const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.slice(0));
```

- The player only receives a format that Hertz has written: PCM, one channel, 24 kHz.
- The file of a recorder does not contain its duration, and Firefox then cannot seek in it. The WAV header does.
- The cost is memory: 48 kB for one second in 16 bits, twice that as floats during the decoding. The limit of 5 minutes and the 10 MB of a file bound it in the interface. A modified client can send a more compressed file: the decoding happens on a click, not on arrival.

### The waves

`src/app/components/home/useWave.ts` draws on a `canvas` in `requestAnimationFrame`. It serves the tuner of the home page, the sign-in page, and the edges between the sections (`Edge.tsx`). Each edge is a function of the position and of the time:

```ts
/** Clear above "it knows", noise above "it never knows". */
halves: {
  height: (at, time, swings) => Math.sin(at * swings * TURN - time * 3) * 0.55,
  noise: (at) => step(at, 0.46, 0.54),
},
```

An `IntersectionObserver` stops the drawing outside of the screen, and `prefers-reduced-motion` leaves one still image. The canvas is `aria-hidden`: it carries no information that the text does not give.

### Verify

The levels of your microphone. Paste this in the console of Hertz, accept, and speak:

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

What the server has (random bytes, no header of a known format):

```bash
docker compose exec app sh -c 'f=$(ls -t /data/files/shared/* | head -1); wc -c < $f; head -c 32 $f | od -An -tx1'
```

### Details that matter

- **Formats.** Chromium and Firefox record Opus in WebM or Ogg, Safari AAC in MP4. `FORMATS` tries AAC first, as every browser plays it.
- **A sound needs a gesture.** The browser refuses `play()` without a recent click.

Related: [Web Crypto](10-web-crypto.md) · [React](13-react.md) · [Features](../02-features.md) · [Encryption](../07-encryption.md#files-and-voice-messages)
