"use strict";

const assert = require("assert");
const { isTargetEnvFile, findEnvValueRanges } = require("../src/privacyMode");

let passed = 0;

function test(name, fn) {
  fn();
  passed++;
}

test("matches standard and suffixed .env files", () => {
  assert.strictEqual(isTargetEnvFile(".env"), true);
const base = path.posix.basename(String(filePath).replace(/\\/g, '/')).toLowerCase();
  assert.strictEqual(isTargetEnvFile("C:\\app\\.env.production"), true);
  assert.strictEqual(isTargetEnvFile("staging.env"), true);
});

test("excludes template and non-env files", () => {
  assert.strictEqual(isTargetEnvFile(".env.example"), false);
  assert.strictEqual(isTargetEnvFile(".env.sample"), false);
  assert.strictEqual(isTargetEnvFile(".env.template"), false);
  assert.strictEqual(isTargetEnvFile(".env.dist"), false);
  assert.strictEqual(isTargetEnvFile("index.js"), false);
  assert.strictEqual(isTargetEnvFile(""), false);
  assert.strictEqual(isTargetEnvFile(null), false);
});


test("masks standard, exported, and spaced assignments", () => {
  const input = [
    "API_KEY=sk-123456",
    "export DB_PASS = supersecret  ",
    "URL=postgres:" + "//user:pass@host/db?ssl=true",
  ].join("\n");

  const lines = input.split("\n");
  const ranges = findEnvValueRanges(input);

  assert.strictEqual(ranges.length, 3);
  assert.strictEqual(lines[0].slice(ranges[0].startCol, ranges[0].endCol), "sk-123456");
  assert.strictEqual(lines[1].slice(ranges[1].startCol, ranges[1].endCol), "supersecret");
  assert.strictEqual(
    lines[2].slice(ranges[2].startCol, ranges[2].endCol),
    "postgres" + "://user:pass@host/db?ssl=true"
  );
});

test("preserves unquoted inline comments but keeps # inside quotes", () => {
  const input = [
    "TOKEN=abc123 # do not share",
    'QUOTED="abc # inside quotes"',
    "SINGLE='xyz # inside single'",
  ].join("\r\n");

  const lines = input.split(/\r?\n/);
  const ranges = findEnvValueRanges(input);

  assert.strictEqual(ranges.length, 3);
  assert.strictEqual(lines[0].slice(ranges[0].startCol, ranges[0].endCol), "abc123");
  assert.strictEqual(
    lines[1].slice(ranges[1].startCol, ranges[1].endCol),
    '"abc # inside quotes"'
  );
  assert.strictEqual(
    lines[2].slice(ranges[2].startCol, ranges[2].endCol),
    "'xyz # inside single'"
  );
});