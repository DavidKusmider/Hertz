import type { T } from "@/i18n";
import type { MessageBody, SharedFile, Voice } from "@/types";

const isText = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max;
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

function toVoice(value: any): Voice | undefined {
  if (!value || !isCount(value.seconds) || !Array.isArray(value.peaks) || value.peaks.length > 100 || !value.peaks.every(isCount)) return undefined;
  return { seconds: Math.min(value.seconds, 3600), peaks: value.peaks.map((peak: number) => Math.min(peak, 100)) };
}
function toFile(value: any): SharedFile | undefined {
  if (!value || ![value.id, value.key, value.iv, value.type].every((one) => isText(one, 200)) || !isText(value.name, 300) || !isCount(value.size)) return undefined;
  const { id, name, type, size, key, iv } = value;
  const voice = toVoice(value.voice);
  return { id, name, type, size, key, iv, ...(voice && { voice }) };
}

/**
 * The server cannot check what is encrypted, so another member could put
 * anything in it. Only the known fields are kept, with the right types.
 */
export function toBody(json: string): MessageBody | null {
  try {
    const value = JSON.parse(json);
    if (!value || !isText(value.text, 20_000)) return null;
    const file = toFile(value.file);
    return {
      text: value.text,
      ...(Number.isSafeInteger(value.reply) && { reply: value.reply }),
      ...(file && { file }),
      ...(value.forwarded === true && { forwarded: true as const }),
    };
  } catch {
    return null;
  }
}

/** One line for the lists, the quotes and the search. */
export const summary = (body: MessageBody, t: T) => body.text || (body.file?.voice ? t("Voice message") : body.file?.name) || "";
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
