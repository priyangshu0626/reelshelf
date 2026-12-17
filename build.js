import { build } from "esbuild";
import { mkdir, writeFile, readFile } from "node:fs/promises";
const result = await build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  minify: true,
  write: false,
  outdir: "dist",
  loader: { ".png": "dataurl", ".woff2": "dataurl" },
  jsx: "automatic",
  legalComments: "inline",
  define: { "process.env.NODE_ENV": '"production"' },
});
const part = (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text;
await mkdir("dist", { recursive: true });
await writeFile(
  "dist/index.html",
  `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>ReelShelf · Your saved library</title><link rel="icon" href="data:,"><style>${part(".css")}</style></head><body><div id="root"></div><script>${part(".js").replace(/<\/script/gi, "<\\/script")}</script></body></html>`,
);
const notes = await Promise.all(
  ["LICENSE", "THIRD_PARTY_NOTICES.txt"].map((file) => readFile(file, "utf8")),
);
const html = await readFile("dist/index.html", "utf8");
await writeFile(
  "dist/index.html",
  html + "\n<!--\n" + notes.join("\n").replaceAll("--", "—") + "\n-->",
);
const { zipSync } = await import("fflate");
const files = {};
for (const file of ["manifest.json", "bridge.js", "worker.js", "player.js"])
  files["ReelShelf-Playback/" + file] = await readFile("helper/" + file);
await writeFile("dist/ReelShelf-Playback.zip", zipSync(files));
