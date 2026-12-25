import "dotenv/config";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ALLOWED_TEST_HOSTS = new Set(["127.0.0.1", "localhost"]);
const DEDICATED_TEST_DB_NAME_RE = /^(?:[a-z0-9_]+_test|test_[a-z0-9_]+)$/i;
const PRODUCTION_PORT = 3306;

/**
 * Isolated test-only DB seed fixture.
 * Preserves production `scripts/seed.ts` semantics (`molit_gov` remains MOCK_ACTIVE there)
 * while provisioning the synthetic ACTIVE `molit_gov` fixture expected by
 * `tests/admin-management.test.ts` on isolated test databases.
 *
 * Fail-closed: requires NODE_ENV=test, explicit HUZY_CAR_TEST_SEED=1 flag,
 * local loopback host, explicit non-3306 port, and a dedicated *_test DB name.
 * No bypass environment variable is honored.
 */
export function assertIsolatedTestDatabase(env: NodeJS.ProcessEnv = process.env): void {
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
  if (!Number.isInteger(portNum) || portNum < 1024 || portNum > 65535 || portNum === PRODUCTION_PORT) {
    throw new Error(
      `Refusing test fixture seed on port ${parsed.port}; requires an explicit isolated port (1024-65535, not 3306)`,
    );
  }

  const dbName = parsed.pathname.replace(/^\/+/, "");
  if (!dbName || !DEDICATED_TEST_DB_NAME_RE.test(dbName)) {
    throw new Error(
      `Refusing test fixture seed against non-test database (${dbName || "unset"}); requires *_test or test_* identity`,
    );
  }
}

export async function runTestFixtureSeed(): Promise<void> {
  assertIsolatedTestDatabase();

  const repoRoot = path.resolve(import.meta.dirname, "../..");
  const baseSeedScript = path.join(repoRoot, "scripts", "seed.ts");

  // Run the unmodified production seed script first so catalog/board/user fixtures stay canonical.
  execFileSync(process.execPath, ["--import", "tsx", baseSeedScript], {
    cwd: repoRoot,
    env: process.env,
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
