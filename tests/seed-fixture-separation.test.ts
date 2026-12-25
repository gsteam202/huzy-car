import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  assertIsolatedTestDatabase,
  assertRestrictedTestGrants,
  buildSanitizedSeedEnv,
  DISPOSABLE_TEST_MARKER_SETTING_KEY,
  verifyDisposableTestDatabase,
} from "./fixtures/seed-test-fixture";

const VALID_ISOLATED_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  HUZY_CAR_TEST_SEED: "1",
  HUZY_CAR_TEST_DISPOSABLE_MARKER: "disposable-ci-20261226-nonce",
  DATABASE_URL: "mysql://huzy_car_test:secret@127.0.0.1:13345/huzy_car_test",
};

test("scripts/seed.ts preserves production MOCK_ACTIVE semantics for molit_gov", () => {
  const seedSource = fs.readFileSync(path.resolve(process.cwd(), "scripts/seed.ts"), "utf8");
  assert.match(seedSource, /providerCode:\s*["']molit_gov["']/);
  assert.match(seedSource, /status:\s*["']MOCK_ACTIVE["']/);
  assert.match(seedSource, /승인대기 \/ Mock 모드/);
  assert.doesNotMatch(seedSource, /공공데이터포털 승인 완료/);
});

test("seed-test-fixture.ts does not preload dotenv or forward unfiltered process.env", () => {
  const fixtureSource = fs.readFileSync(
    path.resolve(process.cwd(), "tests/fixtures/seed-test-fixture.ts"),
    "utf8",
  );
  assert.doesNotMatch(fixtureSource, /import\s+["']dotenv\/config["']/);
  assert.doesNotMatch(fixtureSource, /\benv:\s*process\.env\b/);
  assert.match(fixtureSource, /buildSanitizedSeedEnv/);
  assert.match(fixtureSource, /verifyDisposableTestDatabase/);
});

test("assertIsolatedTestDatabase enforces test env, flag, disposable marker, restricted user, loopback host, non-3306 port, and *_test DB", () => {
  for (const badEnv of ["production", "development", undefined] as const) {
    assert.throws(
      () =>
        assertIsolatedTestDatabase({
          ...VALID_ISOLATED_ENV,
          NODE_ENV: badEnv,
        } as NodeJS.ProcessEnv),
      /NODE_ENV=test/,
    );
  }

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        HUZY_CAR_TEST_SEED: undefined,
      }),
    /HUZY_CAR_TEST_SEED=1/,
  );

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        HUZY_CAR_TEST_SEED: "true",
      }),
    /HUZY_CAR_TEST_SEED=1/,
  );

  for (const badMarker of [undefined, "", "1", "short", "bad space marker!"] as const) {
    assert.throws(
      () =>
        assertIsolatedTestDatabase({
          ...VALID_ISOLATED_ENV,
          HUZY_CAR_TEST_DISPOSABLE_MARKER: badMarker,
        } as NodeJS.ProcessEnv),
      /HUZY_CAR_TEST_DISPOSABLE_MARKER/,
    );
  }

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        DATABASE_URL: undefined,
      }),
    /DATABASE_URL must be set/,
  );

  // Rejects privileged or non-test-scoped SQL usernames even on isolated host/port
  for (const badUser of ["root", "admin", "huzy_car", "user", ""] as const) {
    assert.throws(
      () =>
        assertIsolatedTestDatabase({
          ...VALID_ISOLATED_ENV,
          DATABASE_URL: `mysql://${badUser}:pass@127.0.0.1:13345/huzy_car_test`,
        }),
      /non-restricted or privileged DB user/,
    );
  }

  // Rejects non-local host even when legacy ALLOW_NONLOCAL_TEST_SEED=1 bypass is attempted
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        ALLOW_NONLOCAL_TEST_SEED: "1",
        DATABASE_URL: "mysql://huzy_car_test:pass@10.0.0.5:13345/huzy_car_test",
      }),
    /non-local host/,
  );

  // Rejects omitted port (implicit 3306) and explicit production port 3306
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        DATABASE_URL: "mysql://huzy_car_test:pass@localhost/huzy_car_test",
      }),
    /non-3306 port/,
  );

  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        DATABASE_URL: "mysql://huzy_car_test:pass@localhost:3306/huzy_car_test",
      }),
    /not 3306/,
  );

  // Rejects production/non-test database identity even on isolated port
  assert.throws(
    () =>
      assertIsolatedTestDatabase({
        ...VALID_ISOLATED_ENV,
        DATABASE_URL: "mysql://huzy_car_test:pass@127.0.0.1:13345/huzy_car",
      }),
    /non-test database/,
  );

  assert.doesNotThrow(() => assertIsolatedTestDatabase(VALID_ISOLATED_ENV));
  assert.doesNotThrow(() =>
    assertIsolatedTestDatabase({
      ...VALID_ISOLATED_ENV,
      DATABASE_URL: "mysql://test_runner:pass@localhost:13345/test_huzy_car",
    }),
  );
});

test("buildSanitizedSeedEnv allows only safe runtime keys and strips secrets/markers", () => {
  const dirtyEnv: NodeJS.ProcessEnv = {
    ...VALID_ISOLATED_ENV,
    PATH: "/usr/bin:/bin",
    TZ: "Asia/Seoul",
    NEXTAUTH_SECRET: "super-secret-value",
    GOOGLE_CLIENT_SECRET: "google-secret",
    XAPI_KEY: "xapi-secret",
    ENCAR_API_KEY: "encar-secret",
    GITHUB_TOKEN: "ghp_secret",
    ALLOW_NONLOCAL_TEST_SEED: "1",
  };

  const sanitized = buildSanitizedSeedEnv(dirtyEnv);
  assert.equal(sanitized.NODE_ENV, "test");
  assert.equal(sanitized.DATABASE_URL, VALID_ISOLATED_ENV.DATABASE_URL);
  assert.equal(sanitized.DOTENV_CONFIG_PATH, os.devNull);
  assert.equal(sanitized.PATH, "/usr/bin:/bin");
  assert.equal(sanitized.TZ, "Asia/Seoul");

  for (const forbidden of [
    "NEXTAUTH_SECRET",
    "GOOGLE_CLIENT_SECRET",
    "XAPI_KEY",
    "ENCAR_API_KEY",
    "GITHUB_TOKEN",
    "HUZY_CAR_TEST_SEED",
    "HUZY_CAR_TEST_DISPOSABLE_MARKER",
    "ALLOW_NONLOCAL_TEST_SEED",
  ]) {
    assert.equal(sanitized[forbidden], undefined, `must strip ${forbidden}`);
  }
});

test("assertRestrictedTestGrants rejects global, multi-schema, and GRANT OPTION privileges", () => {
  assert.doesNotThrow(() =>
    assertRestrictedTestGrants(
      [
        "GRANT USAGE ON *.* TO `huzy_car_test`@`127.0.0.1`",
        "GRANT ALL PRIVILEGES ON `huzy_car_test`.* TO `huzy_car_test`@`127.0.0.1`",
      ],
      "huzy_car_test",
      "huzy_car_test@127.0.0.1",
    ),
  );

  assert.throws(
    () =>
      assertRestrictedTestGrants(
        ["GRANT ALL PRIVILEGES ON *.* TO `root`@`localhost`"],
        "huzy_car_test",
        "root@localhost",
      ),
    /restricted test-only account/,
  );

  assert.throws(
    () =>
      assertRestrictedTestGrants(
        ["GRANT ALL PRIVILEGES ON *.* TO `huzy_car_test`@`127.0.0.1`"],
        "huzy_car_test",
        "huzy_car_test@127.0.0.1",
      ),
    /non-USAGE global privilege/,
  );

  assert.throws(
    () =>
      assertRestrictedTestGrants(
        [
          "GRANT USAGE ON *.* TO `huzy_car_test`@`127.0.0.1`",
          "GRANT ALL PRIVILEGES ON `huzy_car_test`.* TO `huzy_car_test`@`127.0.0.1` WITH GRANT OPTION",
        ],
        "huzy_car_test",
        "huzy_car_test@127.0.0.1",
      ),
    /GRANT OPTION/,
  );

  assert.throws(
    () =>
      assertRestrictedTestGrants(
        [
          "GRANT USAGE ON *.* TO `huzy_car_test`@`127.0.0.1`",
          "GRANT SELECT ON `huzy_car`.* TO `huzy_car_test`@`127.0.0.1`",
        ],
        "huzy_car_test",
        "huzy_car_test@127.0.0.1",
      ),
    /outside isolated schema/,
  );
});

test("verifyDisposableTestDatabase requires matching schema, restricted grants, and site_settings nonce", async () => {
  const validGrants = [
    { "Grants for huzy_car_test@127.0.0.1": "GRANT USAGE ON *.* TO `huzy_car_test`@`127.0.0.1`" },
    { "Grants for huzy_car_test@127.0.0.1": "GRANT ALL PRIVILEGES ON `huzy_car_test`.* TO `huzy_car_test`@`127.0.0.1`" },
  ];

  // Happy path
  await assert.doesNotReject(() =>
    verifyDisposableTestDatabase(VALID_ISOLATED_ENV, {
      async query(sql: string, params?: unknown[]) {
        if (sql.includes("SELECT DATABASE()")) {
          return [{ currentDb: "huzy_car_test", currentUser: "huzy_car_test@127.0.0.1" }];
        }
        if (sql.includes("SHOW GRANTS")) {
          return validGrants;
        }
        if (sql.includes("site_settings")) {
          assert.deepEqual(params, [DISPOSABLE_TEST_MARKER_SETTING_KEY]);
          return [{ settingValue: VALID_ISOLATED_ENV.HUZY_CAR_TEST_DISPOSABLE_MARKER }];
        }
        throw new Error(`Unexpected SQL: ${sql}`);
      },
    }),
  );

  // Rejects missing or mismatched disposable marker
  await assert.rejects(
    () =>
      verifyDisposableTestDatabase(VALID_ISOLATED_ENV, {
        async query(sql: string) {
          if (sql.includes("SELECT DATABASE()")) {
            return [{ currentDb: "huzy_car_test", currentUser: "huzy_car_test@127.0.0.1" }];
          }
          if (sql.includes("SHOW GRANTS")) {
            return validGrants;
          }
          return [{ settingValue: "wrong-marker-value" }];
        },
      }),
    /disposable instance marker/,
  );

  // Rejects connected database mismatch
  await assert.rejects(
    () =>
      verifyDisposableTestDatabase(VALID_ISOLATED_ENV, {
        async query(sql: string) {
          if (sql.includes("SELECT DATABASE()")) {
            return [{ currentDb: "huzy_car", currentUser: "huzy_car_test@127.0.0.1" }];
          }
          return [];
        },
      }),
    /does not match huzy_car_test/,
  );
});
