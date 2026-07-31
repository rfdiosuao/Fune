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
  assert.match(html, /FAQPage/);
  assert.match(html, />丢个服</);
  assert.match(html, /Minecraft \/ 我的世界服务器列表/);
  assert.match(html, /找一个真的 Minecraft 服务器/);
  assert.match(html, /服务器 IP 会被验证吗？/);
  assert.match(html, /每个房间都带服务器 IP/);
  assert.match(html, /连续离线 48 小时/);
  assert.match(html, /https:\/\/github\.com\/rfdiosuao\/Fune/);
  assert.match(html, /GitHub · 开源代码/);
  assert.doesNotMatch(html, />站点地图</);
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
  const indexNowKey = await readFile(
    new URL("../public/indexnow-key.txt", import.meta.url),
    "utf8",
  );
  const indexNowScript = await readFile(
    new URL("../scripts/submit-indexnow.mjs", import.meta.url),
    "utf8",
  );

  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Sitemap: https:\/\/fune\.heang\.top/);
  assert.match(sitemap, /<loc>https:\/\/fune\.heang\.top\/<\/loc>/);
  assert.match(sitemap, /<image:image>/);
  assert.equal(JSON.parse(manifest).lang, "zh-CN");
  assert.match(indexNowKey.trim(), /^[a-f0-9]{32}$/);
  assert.match(indexNowScript, /https:\/\/api\.indexnow\.org\/indexnow/);
  assert.match(indexNowScript, /keyLocation/);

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

test("发布入口使用弹窗与兼容海报", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const nginx = await readFile(
    new URL("../deploy/nginx-fune.conf", import.meta.url),
    "utf8",
  );
  const cloudflareGuard = await readFile(
    new URL("../deploy/fune-cloudflare-allow.conf", import.meta.url),
    "utf8",
  );
  const service = await readFile(
    new URL("../deploy/fune-api.service", import.meta.url),
    "utf8",
  );
  const compatiblePoster = await stat(
    new URL("../public/hero-fune-share.jpg", import.meta.url),
  );

  assert.match(page, /role="dialog"/);
  assert.match(page, /aria-modal="true"/);
  assert.match(page, /closeOnEscape/);
  assert.match(page, /name="version"/);
  assert.match(page, /26\.2（最新正式版）/);
  assert.match(page, /服务器本体版本/);
  assert.match(page, /Via 多版本可进/);
  assert.match(page, /name="minVersion"/);
  assert.match(page, /name="maxVersion"/);
  assert.match(page, /multiVersionDetected/);
  assert.match(page, /公开兼容/);
  assert.match(page, /VIA /);
  assert.match(page, /name="loader"/);
  assert.match(page, /NeoForge/);
  assert.match(page, /name="packMode"/);
  assert.match(page, /无需整合包/);
  assert.match(page, /AI 帮我填/);
  assert.match(page, /aiEnhanced/);
  assert.match(page, /fetch\("\/api\/probe"/);
  assert.match(page, /probeFeedback/);
  assert.match(page, /className="probe-summary"/);
  assert.match(page, /PROBE 2\.0/);
  assert.match(page, /近 24 小时在线/);
  assert.match(page, /协议编号/);
  assert.match(page, /SRV 自动寻址/);
  assert.match(page, /只读取服务器主动公开的信息，不模拟玩家登录/);
  assert.match(page, /把坐标发出来/);
  assert.match(page, /探针先验服/);
  assert.match(page, /form\.get\("password"\)/);
  assert.match(page, /管理密码/);
  assert.match(page, /先证明你是服主/);
  assert.match(page, /requestManagementAccess/);
  assert.match(page, /\/manage`/);
  assert.match(page, /className="probe-manage-link"/);
  assert.match(page, /openManagement\(selectedServer\)/);
  assert.doesNotMatch(page, /className="manage-button"/);
  assert.match(page, /method: isEditing \? "PUT" : "POST"/);
  assert.match(page, /method: "DELETE"/);
  assert.match(page, /删除这个服/);
  assert.match(page, /remainingAttempts/);
  assert.match(page, /managementLocked/);
  assert.doesNotMatch(page, /把门打开/);
  assert.match(page, /shareServer/);
  assert.match(page, /navigator\.share/);
  assert.match(page, /分享这个服/);
  assert.match(page, /专属链接 \/s\//);
  assert.match(page, /window\.location\.pathname\.match/);
  assert.match(page, /\^\\\/s\\\/\(\[0-9a-f\]\{16\}\)/);
  assert.match(page, />自动探测</);
  assert.match(page, /fetch\("\/api\/servers"/);
  assert.match(page, /window\.sessionStorage\.getItem\(SERVER_CACHE_KEY\)/);
  assert.match(page, /window\.sessionStorage\.setItem/);
  assert.match(page, /正在打开/);
  assert.match(page, /server\.coverUrl/);
  assert.match(page, /server\.iconUrl/);
  assert.match(page, /className="server-icon"/);
  assert.match(
    page,
    /<h2 id="probe-detail-title">\{selectedServer\.address\}<\/h2>/,
  );
  assert.doesNotMatch(page, /世界回声/);
  assert.match(page, /封面生成中/);
  assert.match(page, /hero-fune-share\.jpg\?v=3/);
  assert.doesNotMatch(page, /hero-fune-\d+\.avif/);
  assert.match(nginx, /location ~ "\^\/s\/\[0-9a-f\]\{16\}/);
  assert.match(nginx, /proxy_pass http:\/\/127\.0\.0\.1:18794/);
  assert.match(nginx, /limit_except GET POST PUT DELETE/);
  assert.match(nginx, /if \(\$fune_from_cloudflare = 0\)/);
  assert.match(
    cloudflareGuard,
    /geo \$realip_remote_addr \$fune_from_cloudflare/,
  );
  assert.doesNotMatch(cloudflareGuard, /^deny all;/m);
  assert.match(service, /-g www-data -m 0710 \/var\/lib\/fune/);
  assert.match(service, /-g www-data -m 0750 \/var\/lib\/fune\/covers/);
  assert.ok(compatiblePoster.size < 300_000);
  await assert.rejects(
    access(new URL("../public/hero-fune-v3.png", import.meta.url)),
  );
});
