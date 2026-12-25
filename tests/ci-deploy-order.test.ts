import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("deploy.yml runs verification and staging build before live rsync", () => {
  const workflowPath = path.resolve(process.cwd(), ".github/workflows/deploy.yml");
  const workflow = fs.readFileSync(workflowPath, "utf8");

  const verifyIdx = workflow.indexOf("./deploy.sh --verify-only");
  const buildIdx = workflow.indexOf("./deploy.sh --build-only");
  const rsyncIdx = workflow.indexOf("rsync ");
  const restartIdx = workflow.indexOf("./deploy.sh --restart-only");

  assert.ok(verifyIdx > -1, "deploy.yml must run ./deploy.sh --verify-only");
  assert.ok(buildIdx > -1, "deploy.yml must run ./deploy.sh --build-only");
  assert.ok(rsyncIdx > -1, "deploy.yml must sync verified release with rsync");
  assert.ok(restartIdx > -1, "deploy.yml must restart service after sync");

  assert.ok(verifyIdx < buildIdx, "verify step must run before build step");
  assert.ok(buildIdx < rsyncIdx, "build step must run before live rsync");
  assert.ok(rsyncIdx < restartIdx, "live rsync must run before service restart");
});

test("deploy.sh enforces frozen lockfile, ignore-scripts, prod audit, lint, typecheck, and test suites", () => {
  const deployShPath = path.resolve(process.cwd(), "deploy.sh");
  const deploySh = fs.readFileSync(deployShPath, "utf8");

  assert.doesNotMatch(deploySh, /--frozen-lockfile=false/);
  assert.doesNotMatch(deploySh, /dangerouslyAllowAllBuilds/);

  assert.match(deploySh, /pnpm install --frozen-lockfile --ignore-scripts/);
  assert.match(deploySh, /pnpm audit --prod --audit-level=high/);
  assert.match(deploySh, /npm run db:generate/);
  assert.match(deploySh, /npm run typecheck/);
  assert.match(deploySh, /npm run lint/);
  assert.match(deploySh, /npm run test:unit/);
  assert.match(deploySh, /npm run test:catalog/);
  assert.match(deploySh, /npm run test:withdrawal/);
  assert.match(deploySh, /npm run build/);

  // Unit tests must never receive production .env or live DATABASE_URL
  const verifySectionEnd = deploySh.indexOf("run_build()");
  assert.ok(verifySectionEnd > 0);
  const verifySection = deploySh.slice(0, verifySectionEnd);
  assert.match(verifySection, /DOTENV_CONFIG_PATH=\/dev\/null/);
  assert.doesNotMatch(verifySection, /source "\$ENV_FILE"/);
});
