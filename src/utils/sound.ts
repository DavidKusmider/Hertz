const RATE = 24_000; // enough for a voice, and half the memory

/** One channel, 16 bits: every browser plays it, knows its length and can jump in it. */
function toWav(samples: Float32Array): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, value: string) => Array.from(value).forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((value, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, value)) * 0x7fff, true));
  return new Blob([view], { type: "audio/wav" });
}

/** For the click itself: browsers only let a sound start by itself after a first one was asked for by hand. */
export const silence = () => URL.createObjectURL(toWav(new Float32Array(240)));

/**
 * Recorders write files without their length. Firefox then never says when it
 * has found it, so the sound is decoded here instead of waiting for the browser.
 */
export async function toPlayable(bytes: ArrayBuffer): Promise<{ address: string, seconds: number }> {
  const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.slice(0));
  return { address: URL.createObjectURL(toWav(sound.getChannelData(0))), seconds: sound.duration };
}
