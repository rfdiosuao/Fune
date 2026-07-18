import {
  cp,
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gzipAsync = promisify(gzip);
const projectRoot = resolve(import.meta.dirname, "..");
const outputRoot = resolve(process.argv[2] ?? `${projectRoot}/out`);
const clientRoot = resolve(projectRoot, "dist/client");
const workerPath = resolve(projectRoot, "dist/server/index.js");

if (outputRoot === projectRoot || outputRoot === "/") {
  throw new Error("Refusing to export over the project or filesystem root");
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });
await cp(clientRoot, outputRoot, { recursive: true });

// vinext currently emits bundled font files even when the page does not
// reference them. Prune that dead payload from the static release.
await rm(resolve(outputRoot, "assets/_vinext_fonts"), {
  recursive: true,
  force: true,
});

const workerUrl = pathToFileURL(workerPath);
workerUrl.searchParams.set("static-export", `${Date.now()}`);
const { default: worker } = await import(workerUrl.href);
const response = await worker.fetch(
  new Request("https://fune.heang.top/", {
    headers: { accept: "text/html" },
  }),
  {
    ASSETS: {
      fetch: async () => new Response("Not found", { status: 404 }),
    },
  },
  {
    waitUntil() {},
    passThroughOnException() {},
  },
);

if (!response.ok) {
  throw new Error(`Static render failed with status ${response.status}`);
}

const html = await response.text();
if (!html.includes("<title>Minecraft服务器列表与IP在线探针｜服呢</title>")) {
  throw new Error("Static render is missing the expected SEO title");
}

await writeFile(resolve(outputRoot, "index.html"), html);

const compressible = /\.(?:css|html|js|json|manifest|svg|txt|xml)$/i;

async function precompress(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await precompress(path);
      continue;
    }
    if (!compressible.test(entry.name) || (await stat(path)).size < 1024) {
      continue;
    }
    const source = await readFile(path);
    await writeFile(`${path}.gz`, await gzipAsync(source, { level: 9 }));
  }
}

await precompress(outputRoot);
console.log(outputRoot);
