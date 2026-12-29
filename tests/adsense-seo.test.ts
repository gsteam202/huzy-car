import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import manifest from "../src/app/manifest";
import robots from "../src/app/robots";
import {
  ADSENSE_CLIENT_ID,
  ADSENSE_SRC,
  ADSENSE_STATE_BINDING,
  isAllowedAdHost,
  shouldRenderAdsense,
  requiresAdDocumentNavigation,
  safeDocumentCallback,
} from "../src/lib/adsense";
import { siteMetadata } from "../src/lib/metadata";

const root = process.cwd();

describe("CAR HUZY AdSense SSR, manifest, SEO regression", () => {
  it("keeps the AdSense client id and gates hosts without changing production host", () => {
    assert.equal(ADSENSE_CLIENT_ID, process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-7785149213798356");
    assert.ok(ADSENSE_SRC.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-"));
    assert.equal(isAllowedAdHost("car.huzy.net"), true);
    assert.equal(isAllowedAdHost("localhost"), false);
    assert.equal(isAllowedAdHost("127.0.0.1"), false);
    assert.equal(isAllowedAdHost("cdn-car.huzy.net"), false);
    assert.equal(isAllowedAdHost("err.huzy.net"), false);
    assert.equal(isAllowedAdHost("car.huzy.net:5470"), true);
  });

  it("renders the SSR loader on public pages only", () => {
    assert.equal(shouldRenderAdsense("/", "car.huzy.net"), true);
    assert.equal(shouldRenderAdsense("/new-cars/hyundai/grandeur", "car.huzy.net"), true);
    assert.equal(shouldRenderAdsense("/guide/ev-subsidy", "car.huzy.net"), true);
    assert.equal(shouldRenderAdsense("/admin", "car.huzy.net"), false);
    assert.equal(shouldRenderAdsense("/admin/cars", "car.huzy.net"), false);
    assert.equal(shouldRenderAdsense("/mypage", "car.huzy.net"), false);
    assert.equal(shouldRenderAdsense("/auth/login", "car.huzy.net"), false);
    assert.equal(shouldRenderAdsense("/community/write", "car.huzy.net"), false);
    assert.equal(shouldRenderAdsense("/", "localhost"), false);
    assert.equal(shouldRenderAdsense("/", "127.0.0.1"), false);
  });

  it("keeps every legal and account route dark without affecting lookalike public paths", () => {
    for (const prefix of ["/privacy", "/terms", "/agreement", "/admin", "/mypage", "/auth", "/community/write", "/api"]) {
      for (const suffix of ["", "/", "/child", "/child.html", "?x=1", "#notice"]) {
        assert.equal(shouldRenderAdsense(prefix + suffix, "car.huzy.net"), false, prefix + suffix);
      }
    }
    for (const path of ["/privacy-guide", "/terms-of-car", "/agreement-model", "/community/writer", "/calculator", "/guide"]) {
      assert.equal(shouldRenderAdsense(path, "car.huzy.net"), true, path);
    }
  });

  it("uses a fresh document only across the ad policy boundary", () => {
    for (const path of ["/privacy", "/terms", "/agreement", "/auth/login?callbackUrl=/mypage", "/mypage", "/admin", "/community/write"]) {
      assert.equal(requiresAdDocumentNavigation("/guide", path), true);
      assert.equal(requiresAdDocumentNavigation(path, "/guide"), true);
    }
    assert.equal(requiresAdDocumentNavigation("/guide", "/new-cars?q=car"), false);
    assert.equal(requiresAdDocumentNavigation("/auth/login", "/auth/register"), false);
    assert.equal(requiresAdDocumentNavigation("/mypage", "/admin"), false);
    assert.equal(requiresAdDocumentNavigation("/guide", "https://example.net"), false);
    assert.equal(requiresAdDocumentNavigation(null, "/guide"), true);
  });

  it("preserves safe same-origin login callback destinations without unsafe native URLs", () => {
    const origin = "https://car.huzy.net";
    assert.equal(safeDocumentCallback("/mypage?tab=saved#list", origin), "/mypage?tab=saved#list");
    assert.equal(safeDocumentCallback(origin + "/community/123", origin), "/community/123");
    for (const value of [null, "https://example.net/a", "//example.net/a", "javascript:alert(1)", origin + "//example.net/a"]) {
      assert.equal(safeDocumentCallback(value, origin), "/");
    }
  });

  it("wires the SSR adsbygoogle script into the root layout and keeps state events", () => {
    const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    assert.ok(layout.includes('requestHeaders.get("x-car-ads") === "1"'));
    assert.ok(layout.includes("ADSENSE_STATE_BINDING"));
    assert.ok(layout.includes("data-car-adsense=\"ssr\""));
    assert.ok(layout.includes("crossOrigin=\"anonymous\""));
    assert.ok(layout.includes('rel="alternate"'));
    assert.ok(layout.includes("application/rss+xml"));
    assert.ok(!layout.includes('name="naver-site-verification"'), "verification meta should come only from siteMetadata");
    assert.ok(ADSENSE_STATE_BINDING.includes("adsense-ready"));
    assert.ok(ADSENSE_STATE_BINDING.includes("adsense-error"));
    assert.ok(ADSENSE_STATE_BINDING.includes("__careAdsenseReady"));

    const proxy = fs.readFileSync(path.join(root, "src/proxy.ts"), "utf8");
    assert.ok(proxy.includes("shouldRenderAdsense"));
    assert.ok(proxy.includes('headers.set("x-car-ads"'));
  });

  it("serves a PWA manifest with existing icons and key automotive shortcuts", () => {
    const m = manifest();
    assert.equal(m.display, "standalone");
    assert.equal(m.start_url, "/");
    assert.ok(m.theme_color);
    assert.ok(m.background_color);
    const icons = m.icons ?? [];
    assert.ok(icons.some((i) => i.sizes === "192x192" && i.type === "image/png"));
    assert.ok(icons.some((i) => i.sizes === "512x512" && i.type === "image/png"));
    assert.ok(icons.some((i) => i.purpose === "maskable"));
    for (const icon of icons) {
      const file = path.join(root, "public", String(icon.src));
      assert.ok(fs.existsSync(file), `manifest icon ${icon.src} must exist`);
    }
    const shortcutUrls = (m.shortcuts ?? []).map((s) => s.url);
    for (const url of ["/new-cars", "/used-cars", "/calculator/budget", "/calculator/tax", "/calculator/installment", "/guide"]) {
      assert.ok(shortcutUrls.includes(url), `missing shortcut ${url}`);
    }
  });

  it("connects manifest, appleWebApp, verification and RSS to metadata", () => {
    assert.equal(siteMetadata.manifest, "/manifest.webmanifest");
    const appleWebApp = siteMetadata.appleWebApp;
    assert.ok(appleWebApp && typeof appleWebApp === "object" && appleWebApp.capable === true);
    assert.ok(siteMetadata.alternates?.canonical);
    const other = (siteMetadata.verification?.other ?? {}) as Record<string, string>;
    assert.equal(other["naver-site-verification"], "356ee301e0e87d7b038ae3033a166e9a994dbd51");
    assert.ok(other["google-site-verification"]);
    assert.ok(other["msvalidate.01"]);
    assert.ok(siteMetadata.openGraph && siteMetadata.twitter);
  });

  it("keeps robots policy with sitemap and auth exclusion", () => {
    const res = robots();
    assert.equal(res.sitemap, "https://car.huzy.net/sitemap.xml");
    const rules = Array.isArray(res.rules) ? res.rules : [res.rules];
    const all = rules.find((r) => r.userAgent === "*");
    assert.ok(all);
    const disallow = Array.isArray(all.disallow) ? all.disallow : [all.disallow];
    assert.ok(disallow.includes("/admin/"));
    assert.ok(disallow.includes("/auth/"));
    assert.ok(disallow.includes("/community/write"));
  });
});
