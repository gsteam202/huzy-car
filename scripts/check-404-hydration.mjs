// Run as a non-root user with playwright-core and a loopback production server.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const origin = "http://car.huzy.net";
const port = Number(process.env.PORT || 3000);
assert(Number.isInteger(port) && port > 0 && port <= 65535);
const browser = await chromium.launch({
  chromiumSandbox: true,
  executablePath: process.env.CHROME_PATH,
  args: [`--host-resolver-rules=MAP car.huzy.net 127.0.0.1:${port}, MAP * ~NOTFOUND`],
});
try {
  for (const width of [1366, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.route("**/*", (route) => {
      const req = route.request();
      return req.method() === "GET" && new URL(req.url()).origin === origin
        ? route.continue()
        : route.abort();
    });
    for (const path of ["/nonexistent-404-check", "/guide/nonexistent-slug"]) {
      const response = await page.goto(origin + path);
      assert.equal(response.status(), 404);
      const link = page.locator('main a[href="/guide"]').first();
      await link.waitFor();
      await page.waitForFunction(() => [...document.querySelectorAll('main a[href="/guide"]')]
        .some((a) => Object.keys(a).some((key) => key.startsWith("__reactProps$"))));
      await page.waitForTimeout(900);
      const tags = await page.locator('meta[name="robots"], meta[name="googlebot"]').evaluateAll(
        (nodes) => nodes.map((node) => node.content.toLowerCase().split(/[,\s]+/)),
      );
      console.log(browser.version(), width, path, tags);
      assert.equal(await page.locator('link[rel="canonical"]').count(), 0);
      assert.ok(await page.locator('meta[name="robots"]').count());
      assert.ok(tags.every((tokens) => tokens.includes("noindex") && !tokens.includes("index")));
    }
    await page.close();
  }
} finally {
  await browser.close();
}
