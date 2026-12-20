import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const navbar = fs.readFileSync(
  path.join(process.cwd(), "src/components/layout/navbar.tsx"),
  "utf8",
);

describe("navbar accessibility", () => {
  it("labels both search inputs (placeholder is not a label)", () => {
    const labels = navbar.match(/aria-label="차량명, 브랜드 검색"/g) ?? [];
    assert.equal(labels.length, 2);
  });

  it("wires menu buttons to their panels with aria-controls", () => {
    assert.match(navbar, /aria-controls="car-tools-menu"/);
    assert.match(navbar, /id="car-tools-menu"/);
    assert.match(navbar, /aria-controls="car-mobile-menu"/);
    assert.match(navbar, /id="car-mobile-menu"/);
    assert.match(navbar, /aria-haspopup="true"/);
  });
});
