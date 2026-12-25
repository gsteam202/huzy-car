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

test("assertIsolatedTestDatabase fails closed on non-test env, missing flag, bypass attempt, prod port 3306, and non-test DB name", () => {
  const validIsolatedEnv: NodeJS.ProcessEnv = {
    NODE_ENV: "test",
    HUZY_CAR_TEST_SEED: "1",
    DATABASE_URL: "mysql://user:pass@127.0.0.1:13345/huzy_car_test",
  };

  // Rejects production, development, and unset NODE_ENV
  for (const badEnv of ["production", "development", undefined] as const) {
    assert.throws(
      () =>
        assertIsolatedTestDatabase({
          ...validIsolatedEnv,
          NODE_ENV: badEnv,
        } as NodeJS.ProcessEnv),
      /NODE_ENV=test/,
    );
  }

  // Rejects missing or non-"1" explicit test seed flag
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        NODE_ENV: "test",
        DATABASE_URL: validIsolatedEnv.DATABASE_URL,
      }),
    /HUZY_CAR_TEST_SEED=1/,
  );

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...validIsolatedEnv,
        HUZY_CAR_TEST_SEED: "true",
      }),
    /HUZY_CAR_TEST_SEED=1/,
  );

  // Rejects missing DATABASE_URL
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        NODE_ENV: "test",
        HUZY_CAR_TEST_SEED: "1",
      }),
    /DATABASE_URL must be set/,
  );

  // Rejects non-local host even when legacy ALLOW_NONLOCAL_TEST_SEED=1 bypass is attempted
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...validIsolatedEnv,
        ALLOW_NONLOCAL_TEST_SEED: "1",
        DATABASE_URL: "mysql://user:pass@10.0.0.5:13345/huzy_car_test",
      }),
    /non-local host/,
  );

  // Rejects omitted port (implicit 3306) and explicit production port 3306 on localhost/127.0.0.1
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...validIsolatedEnv,
        DATABASE_URL: "mysql://user:pass@localhost/huzy_car_test",
      }),
    /non-3306 port/,
  );

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...validIsolatedEnv,
        DATABASE_URL: "mysql://user:pass@localhost:3306/huzy_car_test",
      }),
    /not 3306/,
  );

  // Rejects production/non-test database identity even on isolated port
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...validIsolatedEnv,
        DATABASE_URL: "mysql://user:pass@127.0.0.1:13345/huzy_car",
      }),
    /non-test database/,
  );

  // Allows strictly isolated local test database with explicit test env & flag
  assert.doesNotThrow(() => assertIsolatedTestDatabase(validIsolatedEnv));
  assert.doesNotThrow(() =>
    assertIsolatedTestDatabase({
      ...validIsolatedEnv,
      DATABASE_URL: "mysql://user:pass@localhost:13345/test_huzy_car",
    }),
  );
});
