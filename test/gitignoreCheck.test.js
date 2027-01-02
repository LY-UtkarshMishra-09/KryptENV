"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  hasEnvFiles,
  hasIgnoreCoverage,
  patchIgnoreFile,
  hasClaudeDenyCoverage,
  patchClaudeSettings,
  findUnprotectedTargets,
} = require("../src/gitignoreCheck");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kryptenv-guard-"));

try {
  fs.writeFileSync(path.join(tmpDir, ".env.example"), "API_KEY=\n");
  assert.strictEqual(hasEnvFiles(tmpDir).files.length, 0);
  assert.deepStrictEqual(findUnprotectedTargets(tmpDir), []);

  fs.writeFileSync(path.join(tmpDir, ".env"), "SECRET=123\n");
  let missing = findUnprotectedTargets(tmpDir).map((t) => t.id);
  assert.deepStrictEqual(missing, [".gitignore"]);

  assert.strictEqual(hasIgnoreCoverage(".env.*\n", { files: [".env"] }), false);
  assert.strictEqual(hasIgnoreCoverage(".env*\n", { files: [".env", ".env.local"] }), true);

  const gi = path.join(tmpDir, ".gitignore");
  assert.strictEqual(patchIgnoreFile(gi).updated, true);
  assert.strictEqual(patchIgnoreFile(gi).updated, false);
  assert.deepStrictEqual(findUnprotectedTargets(tmpDir), []);

  fs.mkdirSync(path.join(tmpDir, ".cursor"));
  fs.mkdirSync(path.join(tmpDir, ".claude"));
  fs.writeFileSync(
    path.join(tmpDir, ".claude", "settings.json"),
    JSON.stringify({ theme: "dark" }, null, 2)
  );

  missing = findUnprotectedTargets(tmpDir).map((t) => t.id);
  assert.deepStrictEqual(missing, [".cursorignore", ".claude/settings.json"]);

  assert.deepStrictEqual(
    findUnprotectedTargets(tmpDir, { includeAiGuards: false }),
    []
  );

  const claudePath = path.join(tmpDir, ".claude", "settings.json");
  const firstPatch = patchClaudeSettings(claudePath);
  assert.strictEqual(firstPatch.updated, true);
  assert.strictEqual(patchClaudeSettings(claudePath).updated, false);

  const saved = JSON.parse(fs.readFileSync(claudePath, "utf8"));
  assert.strictEqual(saved.theme, "dark");
  assert.strictEqual(hasClaudeDenyCoverage(JSON.stringify(saved)), true);

  patchIgnoreFile(path.join(tmpDir, ".cursorignore"));
  assert.deepStrictEqual(findUnprotectedTargets(tmpDir), []);

  const badPath = path.join(tmpDir, "bad-settings.json");
  fs.writeFileSync(badPath, "{ broken json");
  const badRes = patchClaudeSettings(badPath);
  assert.strictEqual(badRes.updated, false);
  assert.ok(badRes.error);
  assert.strictEqual(fs.readFileSync(badPath, "utf8"), "{ broken json");

  console.log("gitignoreCheck.test.js: all tests passed");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}