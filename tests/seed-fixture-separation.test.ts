import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { assertIsolatedTestDatabase } from "./fixtures/seed-test-fixture";

test("scripts/seed.ts preserves production MOCK_ACTIVE semantics for molit_gov", () => {
  const seedSource = fs.readFileSync(path.resolve(process.cwd(), "scripts/seed.ts"), "utf8");
  assert.match(seedSource, /providerCode:\s*["']molit_gov["']/);
  assert.match(seedSource, /status:\s*["']MOCK_ACTIVE["']/);
  assert.match(seedSource, /승인대기 \/ Mock 모드/);
  assert.doesNotMatch(seedSource, /공공데이터포털 승인 완료/);
});

test("assertIsolatedTestDatabase blocks production, missing URL, and non-local DB hosts", () => {
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        NODE_ENV: "production",
        DATABASE_URL: "mysql://user:pass@127.0.0.1:3306/car_test",
      }),
    /NODE_ENV=production/,
  );

  assert.throws(
    () => assertIsolatedTestDatabase({ NODE_ENV: "test" }),
    /DATABASE_URL must be set/,
  );

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        NODE_ENV: "test",
        DATABASE_URL: "mysql://user:pass@10.0.0.5:3306/huzy_car",
      }),
    /non-local host/,
  );

  assert.doesNotThrow(() =>
    assertIsolatedTestDatabase({
      NODE_ENV: "test",
      DATABASE_URL: "mysql://user:pass@127.0.0.1:13345/huzy_car_test",
    }),
  );

  assert.doesNotThrow(() =>
    assertIsolatedTestDatabase({
      NODE_ENV: "test",
      DATABASE_URL: "mysql://user:pass@localhost:3306/huzy_car_test",
    }),
  );
});
