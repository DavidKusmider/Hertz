// After "next build": completes .next/standalone, the folder that the Docker
// image runs. Next.js puts its own files there, and only the parts of
// node_modules that they load. This adds the same for our two programs.
import { cpSync, lstatSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import trace from "next/dist/compiled/@vercel/nft/index.js";

const OUT = ".next/standalone";
const { fileList } = await trace.nodeFileTrace(["socket.js", "tools/seed-demo.ts"], {
  ignore: [".next/**", "**/docs/**", "**/*.d.ts"],
  readFile: async (path) => {
    const text = await readFile(path, "utf8").catch(() => null);
    return text !== null && /(src|tools).*\.ts$/.test(path) ? stripTypeScriptTypes(text) : text;
  },
});
for (const file of [...fileList, "package.json", ".next/static"]) {
  if (!lstatSync(file).isDirectory() || file === ".next/static") cpSync(file, `${OUT}/${file}`, { recursive: true, verbatimSymlinks: true });
}
console.log(`${fileList.size} files added to ${OUT}`);
