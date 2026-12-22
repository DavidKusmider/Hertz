import { mkdir, readdir, rm, writeFile, readFile, stat } from "node:fs/promises";
import path from "node:path";

const env = process.env;
const root = () => env.FILES_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "files");
export const isId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);

export const isWebp = (data: Uint8Array) =>
  Buffer.from(data.subarray(0, 4)).toString() === "RIFF" && Buffer.from(data.subarray(8, 12)).toString() === "WEBP";

type Folder = "shared" | "avatars" | "groups";
/** Only identifiers become file names, so no path can leave the folder. */
const place = (folder: Folder, id: string) => {
  if (!isId(id)) throw new Error("bad id");
  return path.join(/*turbopackIgnore: true*/ root(), folder, id);
};

export async function saveFile(folder: Folder, id: string, data: Uint8Array) {
  const file = place(folder, id);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
}
export const loadFile = (folder: Folder, id: string) => readFile(place(folder, id)).catch(() => null);
export const deleteFile = (folder: Folder, id: string) => rm(place(folder, id), { force: true });

let cleaning = false;
/** Deletes the files whose message no longer exists. Runs after each upload. */
export async function cleanFiles(unused: (ids: string[]) => Promise<string[]>) {
  if (cleaning) return;
  cleaning = true;
  try {
    const folder = path.join(/*turbopackIgnore: true*/ root(), "shared");
    const names = (await readdir(folder)).filter(isId);
    const old: string[] = [];
    for (const name of names) if (Date.now() - (await stat(path.join(folder, name))).mtimeMs > 60_000) old.push(name);
    for (let i = 0; i < old.length; i += 500) {
      for (const id of await unused(old.slice(i, i + 500))) await deleteFile("shared", id);
    }
  } catch (error) {
    console.error("cleanFiles:", error);
  } finally {
    cleaning = false;
  }
}
