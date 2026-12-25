import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const DB_INTEGRATION_TESTS = new Set([
  "admin-management.test.ts",
  "recommendation.test.ts",
  "seo-sitemap.test.ts",
]);

const testsDir = path.resolve(import.meta.dirname, "../tests");
const unitTestFiles = readdirSync(testsDir)
  .filter((file) => file.endsWith(".test.ts") && !DB_INTEGRATION_TESTS.has(file))
  .sort()
  .map((file) => path.join("tests", file));

if (unitTestFiles.length === 0) {
  console.error("No unit test files discovered under tests/");
  process.exit(1);
}

execFileSync(
  process.execPath,
  ["--import", "tsx", "--test", ...unitTestFiles],
  {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: process.env,
    stdio: "inherit",
  },
);
