import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../public/media/", import.meta.url));
const languages = ["zh-Hans", "zh-Hant", "ja"];
const catalog = JSON.parse(await readFile(new URL("../.vitepress/theme/games.json", import.meta.url)));
const videos = (await readdir(path.join(root, "reels"))).filter((name) => name.endsWith(".mp4")).sort();
const scenes = new Set(videos.map((name) => name.slice(0, -4)));
const images = (await readdir(path.join(root, "play"))).filter((name) => name.endsWith(".webp")).sort();
const indexFile = path.join(root, "play/screenshots.json");
const docRoot = path.resolve(root, "../..");
const expected = new Set(catalog.map((game) => game.id));
for (const folder of ["", "zh-Hant", "ja"]) {
  const dir = path.join(docRoot, folder);
  for (const name of [
    ...(await readdir(dir)),
    ...(await readdir(path.join(dir, "play"))).map((name) => "play/" + name),
  ]) {
    if (!name.endsWith(".md")) continue;
    const text = await readFile(path.join(dir, name), "utf8");
    if (name.startsWith("play/") && !text.includes('scenes="' + path.basename(name, ".md") + '"'))
      throw Error("Missing demo in " + name);
    for (const match of text.matchAll(/<ScreenGuide scenes="([^"]+)"/g))
      for (const key of match[1].split(" ")) expected.add(key);
  }
}
for (const key of expected) {
  if (!scenes.has(key)) throw Error("Missing recording for " + key);
  for (const lang of languages) {
    for (const kind of ["desktop", "mobile", ...(catalog.some((g) => g.id === key) ? ["thumb"] : [])]) {
      const file = key + "-" + lang + "-" + kind + ".webp";
      if (!images.includes(file)) throw Error("Missing " + file);
    }
  }
}
if (!scenes.has("mobile")) throw Error("Missing mobile recording");
async function details(dir, names) {
  return Promise.all(
    names.map(async (file) => {
      const data = await readFile(path.join(root, dir, file));
      return { file, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
    }),
  );
}
const thumbnails = images.filter((name) => name.endsWith("-thumb.webp")).length;
const manifest = {
  languages,
  screenshots: images.length - thumbnails,
  thumbnails,
  files: await details("play", images),
  recordings: await details("reels", videos),
};
const text = JSON.stringify(manifest, null, 2) + "\n";
if (process.argv.includes("--write")) await writeFile(indexFile, text);
else if ((await readFile(indexFile, "utf8")) !== text)
  throw Error("Run pnpm --dir docs run media:index after updating captures");
console.log(manifest.screenshots + " screenshots, " + thumbnails + " thumbnails, " + videos.length + " videos");
