import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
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
}

test("服务器端渲染服呢首页", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(
    html,
    /<title>Minecraft服务器列表与IP在线探针｜服呢<\/title>/,
  );
  assert.match(html, /rel="canonical"/);
  assert.match(html, /https:\/\/fune\.heang\.top/);
  assert.match(html, /name="description"/);
  assert.match(html, /name="robots" content="index, follow/);
  assert.match(html, /property="og:site_name" content="服呢"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /WebApplication/);
  assert.match(html, />丢个服</);
  assert.match(html, /每个房间都带服务器 IP/);
  assert.match(html, /连续离线 48 小时/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("静态发布可生成客户端 RSC 载荷", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("rsc-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const response = await worker.fetch(
    new Request("http://localhost/.rsc", {
      headers: { accept: "text/x-component", RSC: "1" },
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

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/x-component\b/i);
  assert.ok((await response.text()).length > 1_000);
});

test("提供搜索引擎抓取文件与品牌图标", async () => {
  const robots = await readFile(new URL("../public/robots.txt", import.meta.url), "utf8");
  const sitemap = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  const manifest = await readFile(
    new URL("../public/site.webmanifest", import.meta.url),
    "utf8",
  );

  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Sitemap: https:\/\/fune\.heang\.top/);
  assert.match(sitemap, /<loc>https:\/\/fune\.heang\.top\/<\/loc>/);
  assert.match(sitemap, /<image:image>/);
  assert.equal(JSON.parse(manifest).lang, "zh-CN");

  for (const size of [32, 180, 192, 512]) {
    const icon = await stat(
      new URL(`../public/fune-icon-${size}.png`, import.meta.url),
    );
    assert.ok(icon.size > 0);
  }
});

test("已移除临时骨架屏", async () => {
  const packageJson = await readFile(new URL("../package.json", import.meta.url), "utf8");
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("app\/_sites-preview", templateRoot)));
});

test("发布入口使用弹窗与轻量海报", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const desktopPoster = await stat(
    new URL("../public/hero-fune-1280.avif", import.meta.url),
  );
  const mobilePoster = await stat(
    new URL("../public/hero-fune-768.avif", import.meta.url),
  );

  assert.match(page, /role="dialog"/);
  assert.match(page, /aria-modal="true"/);
  assert.match(page, /closeOnEscape/);
  assert.match(page, /select name="version"/);
  assert.match(page, />自动探测</);
  assert.match(page, /fetch\("\/api\/servers"/);
  assert.match(page, /server\.coverUrl/);
  assert.match(page, /封面生成中/);
  assert.match(page, /hero-fune-768\.avif/);
  assert.ok(desktopPoster.size < 150_000);
  assert.ok(mobilePoster.size < 80_000);
  await assert.rejects(
    access(new URL("../public/hero-fune-v3.png", import.meta.url)),
  );
});
