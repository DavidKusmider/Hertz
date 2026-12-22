import { openFile, sealFile } from "@/crypto/envelope";
import type { SharedFile, Voice } from "@/types";

/** A file as this device sees it, before encryption or after decryption. */
export type ClearFile = { name: string; type: string; bytes: ArrayBuffer; voice?: Voice };

export async function download(file: SharedFile): Promise<ArrayBuffer> {
  const answer = await fetch(`/api/files/${file.id}`);
  if (!answer.ok) throw new Error(`file: ${answer.status}`);
  return openFile(await answer.arrayBuffer(), file.key, file.iv);
}

/** Encrypts with a new key, then sends. The server learns the size, not the name or the type. */
export async function upload(groupId: string, { name, type, bytes, voice }: ClearFile): Promise<SharedFile> {
  const { data, key, iv } = await sealFile(bytes);
  const answer = await fetch(`/api/files?group=${groupId}`, { method: "POST", body: data });
  if (!answer.ok) throw new Error(`upload: ${answer.status}`);
  return { id: (await answer.json()).id, name: name.slice(0, 200), type, size: bytes.byteLength, key, iv, ...(voice && { voice }) };
}
