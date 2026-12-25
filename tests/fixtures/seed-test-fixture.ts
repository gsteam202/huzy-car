import { execFileSync } from "node:child_process";
import { timingSafeEqual } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import mariadb, { type Connection } from "mariadb";

const ALLOWED_TEST_HOSTS = new Set(["127.0.0.1", "localhost"]);
const DEDICATED_TEST_DB_NAME_RE = /^(?:[a-z0-9_]+_test|test_[a-z0-9_]+)$/i;
const TEST_DB_USER_RE = /^(?:[a-z0-9_]+_test|test_[a-z0-9_]+)$/i;
const DISPOSABLE_MARKER_RE = /^[a-z0-9][a-z0-9_-]{7,63}$/i;
const DISALLOWED_USERNAMES = new Set([
  "root",
  "admin",
  "administrator",
  "mysql",
  "mariadb",
  "rdsadmin",
  "azure_superuser",
  "huzy",
  "huzy_car",
  "prod",
  "production",
]);
const PRODUCTION_PORT = 3306;
export const DISPOSABLE_TEST_MARKER_SETTING_KEY = "__huzy_car_disposable_test_marker__";

const DISALLOWED_GLOBAL_OR_ADMIN_PRIVILEGES = [
  "ALL PRIVILEGES",
  "SUPER",
  "SHUTDOWN",
  "PROCESS",
  "RELOAD",
  "CREATE USER",
  "FILE",
  "BINLOG ADMIN",
  "CONNECTION ADMIN",
  "READ_ONLY ADMIN",
  "REPLICATION SLAVE",
  "REPLICATION CLIENT",
  "SET USER",
  "FEDERATED ADMIN",
];

const ALLOWED_SEED_ENV_KEYS = [
  "PATH",
  "HOME",
  "TMPDIR",
  "TZ",
  "LANG",
  "LC_ALL",
  "DB_CONNECTION_LIMIT",
  "DB_IDLE_TIMEOUT_SECONDS",
  "DB_MINIMUM_IDLE",
  "DB_SSL",
] as const;

export interface IsolatedTestTarget {
  host: string;
  port: number;
  username: string;
  password: string;
  dbName: string;
  disposableMarker: string;
  databaseUrl: string;
}

export interface DisposableDbQueryRunner {
  query(sql: string, params?: unknown[]): Promise<unknown[]>;
}

function safeDecodeUriComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function safeTimingEqual(left: string, right: string): boolean {
  const leftBuf = Buffer.from(left, "utf8");
  const rightBuf = Buffer.from(right, "utf8");
  if (leftBuf.length !== rightBuf.length || leftBuf.length === 0) {
    return false;
  }
  return timingSafeEqual(leftBuf, rightBuf);
}

/**
 * Isolated test-only DB seed fixture.
 * Preserves production `scripts/seed.ts` semantics (`molit_gov` remains MOCK_ACTIVE there)
 * while provisioning the synthetic ACTIVE `molit_gov` fixture expected by
 * `tests/admin-management.test.ts` on isolated test databases.
 *
 * Fail-closed: requires NODE_ENV=test, explicit HUZY_CAR_TEST_SEED=1 flag,
 * a disposable instance marker/nonce (HUZY_CAR_TEST_DISPOSABLE_MARKER),
 * restricted test-only DB account identity, local loopback host, explicit non-3306 port,
 * and a dedicated *_test or test_* DB name. Does not load dotenv and honors no bypasses.
 */
export function assertIsolatedTestDatabase(
  env: NodeJS.ProcessEnv = process.env,
): IsolatedTestTarget {
  if (env.NODE_ENV !== "test") {
    throw new Error(
      `Refusing to run test fixture seed unless NODE_ENV=test (received: ${env.NODE_ENV ?? "unset"})`,
    );
  }

  if (env.HUZY_CAR_TEST_SEED !== "1") {
    throw new Error(
      "Refusing to run test fixture seed without explicit HUZY_CAR_TEST_SEED=1",
    );
  }

  const disposableMarker = env.HUZY_CAR_TEST_DISPOSABLE_MARKER?.trim() ?? "";
  if (!DISPOSABLE_MARKER_RE.test(disposableMarker)) {
    throw new Error(
      "Refusing to run test fixture seed without valid HUZY_CAR_TEST_DISPOSABLE_MARKER (8-64 alphanumeric/_/- chars)",
    );
  }

  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be set to run the test fixture seed");
  }

  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid URL for test fixture seed");
  }

  if (parsed.protocol !== "mysql:" && parsed.protocol !== "mariadb:") {
    throw new Error(
      `Refusing test fixture seed for unsupported protocol (${parsed.protocol})`,
    );
  }

  if (!ALLOWED_TEST_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `Refusing to run test fixture seed against non-local host (${parsed.hostname}); bypasses are disabled`,
    );
  }

  if (!parsed.port) {
    throw new Error(
      "Refusing test fixture seed without an explicit isolated non-3306 port in DATABASE_URL",
    );
  }

  const portNum = Number(parsed.port);
  if (
    !Number.isInteger(portNum) ||
    portNum < 1024 ||
    portNum > 65535 ||
    portNum === PRODUCTION_PORT
  ) {
    throw new Error(
      `Refusing test fixture seed on port ${parsed.port}; requires an explicit isolated port (1024-65535, not 3306)`,
    );
  }

  const username = safeDecodeUriComponent(parsed.username);
  if (
    !username ||
    DISALLOWED_USERNAMES.has(username.toLowerCase()) ||
    !TEST_DB_USER_RE.test(username)
  ) {
    throw new Error(
      `Refusing test fixture seed for non-restricted or privileged DB user (${username || "unset"}); requires dedicated *_test or test_* account`,
    );
  }

  const dbName = parsed.pathname.replace(/^\/+/, "");
  if (!dbName || !DEDICATED_TEST_DB_NAME_RE.test(dbName)) {
    throw new Error(
      `Refusing test fixture seed against non-test database (${dbName || "unset"}); requires *_test or test_* identity`,
    );
  }

  return {
    host: parsed.hostname,
    port: portNum,
    username,
    password: safeDecodeUriComponent(parsed.password),
    dbName,
    disposableMarker,
    databaseUrl,
  };
}

/**
 * Builds an explicit allowlist environment for spawning `scripts/seed.ts`.
 * Prevents secret/token leakage from parent process.env and blocks dotenv auto-loading.
 */
export function buildSanitizedSeedEnv(
  env: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const target = assertIsolatedTestDatabase(env);
  const sanitized: NodeJS.ProcessEnv = {
    NODE_ENV: "test",
    DATABASE_URL: target.databaseUrl,
    DOTENV_CONFIG_PATH: os.devNull,
  };

  for (const key of ALLOWED_SEED_ENV_KEYS) {
    const val = env[key];
    if (typeof val === "string" && val.length > 0) {
      sanitized[key] = val;
    }
  }

  return sanitized;
}

function extractGrantStrings(rows: unknown[]): string[] {
  const grants: string[] = [];
  for (const row of rows) {
    if (typeof row === "string") {
      grants.push(row);
      continue;
    }
    if (row && typeof row === "object") {
      for (const value of Object.values(row as Record<string, unknown>)) {
        if (typeof value === "string" && value.toUpperCase().startsWith("GRANT ")) {
          grants.push(value);
          break;
        }
      }
    }
  }
  return grants;
}

function extractScalarString(rows: unknown[], preferredKey: string): string {
  const first = rows[0];
  if (!first || typeof first !== "object") {
    return "";
  }
  const record = first as Record<string, unknown>;
  if (typeof record[preferredKey] === "string") {
    return record[preferredKey] as string;
  }
  const firstString = Object.values(record).find((v) => typeof v === "string");
  return typeof firstString === "string" ? firstString : "";
}

export function assertRestrictedTestGrants(
  grants: string[],
  expectedDbName: string,
  currentUserRaw: string,
): void {
  const currentUser = currentUserRaw.split("@")[0]?.replace(/^`|`$/g, "") ?? "";
  if (
    !currentUser ||
    DISALLOWED_USERNAMES.has(currentUser.toLowerCase()) ||
    !TEST_DB_USER_RE.test(currentUser)
  ) {
    throw new Error(
      `Refusing test fixture seed: active SQL user (${currentUser || "unknown"}) is not a restricted test-only account`,
    );
  }

  if (grants.length === 0) {
    throw new Error("Refusing test fixture seed: unable to inspect SQL grants for CURRENT_USER()");
  }

  let hasScopedDbGrant = false;
  const expectedTarget = `${expectedDbName}.*`.toLowerCase();

  for (const grantLine of grants) {
    const match = grantLine.match(/^GRANT\s+(.+?)\s+ON\s+([^\s]+)\s+TO\s+/i);
    if (!match) {
      throw new Error(`Refusing test fixture seed: unrecognized grant statement (${grantLine})`);
    }

    const privilegesUpper = match[1].toUpperCase();
    const targetClean = match[2].replace(/`/g, "").toLowerCase();

    if (/\bWITH\s+GRANT\s+OPTION\b/i.test(grantLine)) {
      throw new Error("Refusing test fixture seed: DB account must not have GRANT OPTION");
    }

    if (targetClean === "*.*") {
      if (privilegesUpper.trim() !== "USAGE") {
        throw new Error(
          `Refusing test fixture seed: DB account has non-USAGE global privilege (${privilegesUpper}) on *.*`,
        );
      }
      continue;
    }

    for (const disallowed of DISALLOWED_GLOBAL_OR_ADMIN_PRIVILEGES) {
      if (disallowed !== "ALL PRIVILEGES" && privilegesUpper.includes(disallowed)) {
        throw new Error(
          `Refusing test fixture seed: DB account holds disallowed privilege (${disallowed})`,
        );
      }
    }

    if (targetClean !== expectedTarget) {
      throw new Error(
        `Refusing test fixture seed: DB account holds grant outside isolated schema ${expectedDbName} (${targetClean})`,
      );
    }

    hasScopedDbGrant = true;
  }

  if (!hasScopedDbGrant) {
    throw new Error(
      `Refusing test fixture seed: DB account lacks explicit schema-scoped grant on ${expectedDbName}.*`,
    );
  }
}

/**
 * Verifies live DB preconditions BEFORE running destructive seed actions:
 * 1) Active schema matches expected isolated test DB name.
 * 2) Active SQL user is a restricted test-only account with schema-scoped grants only.
 * 3) Target DB contains a matching disposable marker nonce in `site_settings`.
 */
export async function verifyDisposableTestDatabase(
  env: NodeJS.ProcessEnv = process.env,
  queryRunner?: DisposableDbQueryRunner,
): Promise<void> {
  const target = assertIsolatedTestDatabase(env);

  let ownConn: Connection | undefined;
  let runner = queryRunner;

  if (!runner) {
    ownConn = await mariadb.createConnection({
      host: target.host,
      port: target.port,
      user: target.username,
      password: target.password,
      database: target.dbName,
      connectTimeout: 5000,
    });
    runner = {
      query: async (sql: string, params?: unknown[]) => {
        const res = await ownConn!.query(sql, params);
        return Array.isArray(res) ? res : [];
      },
    };
  }

  try {
    const dbRows = await runner.query("SELECT DATABASE() AS currentDb, CURRENT_USER() AS currentUser");
    const currentDb = extractScalarString(dbRows, "currentDb");
    const currentUser = extractScalarString(dbRows, "currentUser");

    if (currentDb !== target.dbName) {
      throw new Error(
        `Refusing test fixture seed: connected database (${currentDb || "none"}) does not match ${target.dbName}`,
      );
    }

    const grantRows = await runner.query("SHOW GRANTS FOR CURRENT_USER()");
    const grants = extractGrantStrings(grantRows);
    assertRestrictedTestGrants(grants, target.dbName, currentUser);

    let markerRows: unknown[];
    try {
      markerRows = await runner.query(
        "SELECT settingValue FROM site_settings WHERE settingKey = ? LIMIT 1",
        [DISPOSABLE_TEST_MARKER_SETTING_KEY],
      );
    } catch {
      throw new Error(
        "Refusing test fixture seed: disposable test marker table/row is missing on target database",
      );
    }

    const dbMarker = extractScalarString(markerRows, "settingValue");
    if (!safeTimingEqual(dbMarker, target.disposableMarker)) {
      throw new Error(
        "Refusing test fixture seed: disposable instance marker missing or mismatched on target database",
      );
    }
  } finally {
    if (ownConn) {
      await ownConn.end();
    }
  }
}

export async function runTestFixtureSeed(
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  assertIsolatedTestDatabase(env);
  await verifyDisposableTestDatabase(env);
  const sanitizedEnv = buildSanitizedSeedEnv(env);

  const repoRoot = path.resolve(import.meta.dirname, "../..");
  const baseSeedScript = path.join(repoRoot, "scripts", "seed.ts");

  // Run the unmodified production seed script first with allowlisted env so catalog/board/user fixtures stay canonical.
  execFileSync(process.execPath, ["--import", "tsx", baseSeedScript], {
    cwd: repoRoot,
    env: sanitizedEnv,
    stdio: "inherit",
  });

  const { prisma } = await import("../../src/lib/db");
  try {
    // Synthetic test fixture override for admin-management.test.ts (never applied to scripts/seed.ts).
    await prisma.dataSource.upsert({
      where: { providerCode: "molit_gov" },
      update: {
        name: "국토교통부·한국교통안전공단 자동차종합정보 API (공공데이터포털 승인 완료)",
        status: "ACTIVE",
        licenseInfo: "공공데이터포털 공공누리 제1유형",
      },
      create: {
        providerCode: "molit_gov",
        name: "국토교통부·한국교통안전공단 자동차종합정보 API (공공데이터포털 승인 완료)",
        status: "ACTIVE",
        licenseInfo: "공공데이터포털 공공누리 제1유형",
      },
    });

    console.log("✓ Applied isolated synthetic test fixture (molit_gov=ACTIVE).");
  } finally {
    await prisma.$disconnect();
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  runTestFixtureSeed().catch((error) => {
    console.error("Test fixture seed error:", error);
    process.exit(1);
  });
}
