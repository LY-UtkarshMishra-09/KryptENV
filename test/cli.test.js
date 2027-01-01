"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { run } = require("../bin/kryptenv");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kryptenv-cli-"));

try {
  fs.writeFileSync(path.join(tmpDir, "clean.js"), 'const msg = "hello";\n');
  fs.writeFileSync(path.join(tmpDir, ".env"), "OPENAI_API_KEY=sk-proj-12345" + "67890abcdef1234567890\n");
  assert.strictEqual(run([tmpDir]), 0);

  const leaky = path.join(tmpDir, "leak.js");
  fs.writeFileSync(leaky, 'const k = "' + 'AKIAQ7X9M2' + 'P4L8R6V3W5";\n');
  assert.strictEqual(run([tmpDir]), 1);

  assert.strictEqual(run([tmpDir, "--ignore", "leak.js"]), 0);

  assert.strictEqual(run([path.join(tmpDir, "nope")]), 2);

  console.log("cli.test.js: all tests passed");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}