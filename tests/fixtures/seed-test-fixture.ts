import "dotenv/config";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Isolated test-only DB seed fixture.
 * Preserves production `scripts/seed.ts` semantics (`molit_gov` remains MOCK_ACTIVE there)
 * while provisioning the synthetic ACTIVE `molit_gov` fixture expected by
 * `tests/admin-management.test.ts` on isolated test databases.
 */
export function assertIsolatedTestDatabase(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV === "production") {
    throw new Error("Refusing to run test fixture seed when NODE_ENV=production");
  }

  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be set to run the test fixture seed");
  }

  const parsed = new URL(databaseUrl);
  const isLocalHost = parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  if (!isLocalHost && env.ALLOW_NONLOCAL_TEST_SEED !== "1") {
    throw new Error(
      `Refusing to run test fixture seed against non-local host (${parsed.hostname}) without ALLOW_NONLOCAL_TEST_SEED=1`,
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
