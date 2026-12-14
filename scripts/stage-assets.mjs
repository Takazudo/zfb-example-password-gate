import { cp, mkdir, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { constants } from "node:fs";

const build = "dist";
const output = ".cloudflare/zfb-public";
const staging = output + ".next";

const excluded = (name) => [".assetsignore", ".zfb-cloudflare-modules.json",
    "_worker.js", "_zfb_inner.mjs"].includes(name);

async function copyDirectory(path = "") {
  for (const entry of await readdir(join(build, path), { withFileTypes: true })) {
    const relative = path ? path + "/" + entry.name : entry.name;
    if (excluded(relative, entry)) continue;
    const target = join(staging, relative);
    if (entry.isDirectory()) {
      await mkdir(target);
      await copyDirectory(relative);
    } else if (entry.isFile()) {
      await cp(join(build, relative), target, { mode: constants.COPYFILE_EXCL });
    } else {
      throw new Error("Unexpected entry in the built site: " + relative);
    }
  }
}

await mkdir(".cloudflare", { recursive: true });
await mkdir(staging);
try {
  await copyDirectory();
  await rm(output, { recursive: true, force: true });
  await rename(staging, output);
} finally {
  await rm(staging, { recursive: true, force: true });
}
