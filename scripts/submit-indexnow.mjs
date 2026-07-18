import { readFile } from "node:fs/promises";

const siteUrl = new URL("https://fune.heang.top/");
const key = (
  await readFile(new URL("../public/indexnow-key.txt", import.meta.url), "utf8")
).trim();

if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
  throw new Error("Invalid IndexNow key");
}

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: siteUrl.host,
    key,
    keyLocation: new URL("/indexnow-key.txt", siteUrl).href,
    urlList: [siteUrl.href],
  }),
});

if (![200, 202].includes(response.status)) {
  throw new Error(`IndexNow submission failed with status ${response.status}`);
}

console.log(`IndexNow accepted ${siteUrl.href} with status ${response.status}`);
