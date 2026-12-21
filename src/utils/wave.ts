const byteAt = (signal: string, index: number) => parseInt(signal.slice(index * 2, index * 2 + 2), 16) || 0;

/** Index of the tint of a key: --key-0 to --key-5. */
export const keyTint = (signal: string) => byteAt(signal, 12) % 6;

/** Four groups that two people can read to each other. */
export const keyCode = (signal: string) => signal.slice(0, 16).toUpperCase().match(/.{4}/g)?.join(" ") ?? "";

/**
 * Draws a key fingerprint as a wave: three harmonics whose frequency,
 * amplitude and phase come from its first bytes. Same key, same wave.
 */
export function keyWave(signal: string, width: number, height: number, density = 1) {
  const harmonics = [0, 1, 2].map((n) => ({
    frequency: (1 + n * 3 + (byteAt(signal, n * 3) % 4)) * density,
    amplitude: 0.35 + byteAt(signal, n * 3 + 1) / 390,
    phase: (byteAt(signal, n * 3 + 2) / 255) * Math.PI * 2,
  }));
  const total = harmonics.reduce((sum, { amplitude }) => sum + amplitude, 0);
  const steps = Math.round(width / 1.5);

  return Array.from({ length: steps + 1 }, (_, step) => {
    const x = step / steps;
    const y = harmonics.reduce(
      (sum, { frequency, amplitude, phase }) => sum + amplitude * Math.sin(x * frequency * Math.PI * 2 + phase), 0
    ) / total;
    return `${step ? "L" : "M"}${(x * width).toFixed(1)} ${(height / 2 - y * height * 0.46).toFixed(1)}`;
  }).join("");
}
