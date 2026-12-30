import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { metadata, NOT_FOUND_RECOVERY_LINKS } from "../src/app/not-found";

describe("CAR HUZY custom 404 not-found SEO and recovery regression", () => {
  it("exports non-indexable Korean 404 metadata without a self-referencing canonical", () => {
    assert.equal(typeof metadata.title, "string");
    assert.ok(String(metadata.title).includes("페이지를 찾을 수 없습니다"));
    assert.ok(String(metadata.description).includes("CAR HUZY"));
    assert.equal(metadata.alternates?.canonical, null);

    const robots = metadata.robots;
    assert.ok(robots && typeof robots === "object");
    if (!robots || typeof robots !== "object") return;
    assert.equal(robots.index, false);
    assert.equal(robots.follow, false);
    assert.ok(robots.googleBot && typeof robots.googleBot === "object");
    if (!robots.googleBot || typeof robots.googleBot !== "object") return;
    assert.equal(robots.googleBot.index, false);
    assert.equal(robots.googleBot.follow, false);
  });

  it("provides core internal recovery links without embedding ad slots", () => {
    const hrefs: string[] = NOT_FOUND_RECOVERY_LINKS.map((item) => item.href);
    for (const required of [
      "/new-cars",
      "/used-cars",
      "/lookup",
      "/calculator/tax",
      "/calculator/installment",
      "/guide",
    ]) {
      assert.ok(hrefs.includes(required), `missing recovery link ${required}`);
    }

    const src = fs.readFileSync(path.join(process.cwd(), "src/app/not-found.tsx"), "utf8");
    assert.ok(src.includes('href="/"'), "missing home CTA link");
    assert.ok(src.includes('href="/calculator/budget"'), "missing budget calculator CTA link");
    assert.ok(!src.includes("AdSlot"), "404 page must not render ad slots");
    assert.ok(!src.includes("adsbygoogle"), "404 page must not reference adsbygoogle");
  });
});

it("clears inherited canonical and robots for missing guide and community entries", async (t) => {
  const guide = await import("../src/app/guide/[slug]/page");
  const community = await import("../src/app/community/[id]/page");
  const { prisma } = await import("../src/lib/db");
  const original = prisma.post.findUnique;
  t.after(() => { prisma.post.findUnique = original; });
  Object.assign(prisma.post, { findUnique: async () => null });

  for (const result of [
    await guide.generateMetadata({ params: Promise.resolve({ slug: "nonexistent-slug" }) }),
    await community.generateMetadata({ params: Promise.resolve({ id: "missing" }) }),
  ]) {
    assert.deepEqual(result.alternates, metadata.alternates);
    assert.deepEqual("robots" in result && result.robots, metadata.robots);
  }
});
