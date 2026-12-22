import { accounts } from "./core/db.ts";
import { supabase } from "./core/supabase.ts";

export const isId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);

export const isWebp = (data: Uint8Array) =>
  Buffer.from(data.subarray(0, 4)).toString() === "RIFF" && Buffer.from(data.subarray(8, 12)).toString() === "WEBP";

type Folder = "shared" | "avatars" | "groups";
/** A private bucket: only the secret key of this server opens it. */
const bucket = () => supabase().storage.from("hertz");
/** Only identifiers become file names, so no path can leave the folder. */
const place = (folder: Folder, id: string) => {
  if (!isId(id)) throw new Error("bad id");
  return `${folder}/${id}`;
};

export async function saveFile(folder: Folder, id: string, data: Uint8Array) {
  const { error } = await bucket().upload(place(folder, id), data, { upsert: true, contentType: "application/octet-stream", cacheControl: "0" });
  if (error) throw error;
}
export async function loadFile(folder: Folder, id: string): Promise<Buffer | null> {
  const { data } = await bucket().download(place(folder, id));
  return data && Buffer.from(await data.arrayBuffer());
}
export async function deleteFile(folder: Folder, id: string) {
  const { error } = await bucket().remove([place(folder, id)]);
  if (error) throw error;
}

let isCleaning = false;
/** Deletes the files whose message no longer exists. Runs after each upload. */
export async function cleanFiles() {
  if (isCleaning) return;
  isCleaning = true;
  try {
    const lost = await accounts<{ name: string }>("select hertz_internal.lost_files() as name");
    if (!lost.length) return;
    const { error } = await bucket().remove(lost.map(({ name }) => name));
    if (error) throw error;
  } catch (error) {
    console.error("cleanFiles:", (error as Error).message);
  } finally {
    isCleaning = false;
  }
}
