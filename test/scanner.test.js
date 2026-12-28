"use strict";

const assert = require("node:assert/strict");
const { scanText } = require("../src/scanner");

const providerSample = [
  'const anthropic = "' + 'sk-ant-' + 'api03-a1b2c3d4e5a1b2c3d4e5a1b2c3d4e5a1b2c3d4e5";',
  'const openrouter = "' + 'sk-or-' + 'v1-1234567890abcdefghijklmnop";',
  'const openai = "' + 'sk-' + 'proj-a1b2c3d4e5f6g7h8i9j0k1l2";',
  'const stripe = "' + 'sk_' + 'test_1234567890abcdefghijklmn";',
  'const groq = "' + 'gsk_' + '1234567890abcdef1234567890abcdef";',
  'const gemini = "' + 'AIza' + 'SyDummyKey1234567890abcdefghijklmno";',
  'const supabase = "' + 'sb_' + 'secret_1234567890abcdefghijklmnop";',
  'const hf = "' + 'hf_' + '1234567890abcdefghijklmnop";',
  'const resend = "' + 're_' + '1234567890abcdefghijklmnop";',
  'const pplx = "' + 'pplx-' + '1234567890abcdefghijklmnop";',
  'const fireworks = "' + 'fw_' + '1234567890abcdefghijklmnop";',
  'const langsmith = "' + 'lsv2_' + 'pt_1234567890abcdefghijklmnop";',
  'const aws = "' + 'AKIA' + 'IOSFODNN7EXAMPLE";',
  'const github = "' + 'ghp_' + '1234567890abcdefghijklmnopqrstuvwxyz";',
  'const slack = "' + 'xoxb-' + '1234567890-abcdefghij";',
  'const jwt = "' + 'eyJ' + 'hbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U";',
  'const db = "' + 'postgres:' + '//admin:s3cr3tP4ss@localhost:5432/mydb";',
  'const pem = "' + '-----BEGIN ' + 'RSA PRIVATE KEY-----";',
].join("\n");

const providerResult = scanText(providerSample);
assert.equal(providerResult.findings.length, 18, "Expected all 18 provider hits");
assert.ok(providerResult.findings.some((f) => f.defaultKey === "OPENROUTER_API"));

const entropySample = 'const app_secret = "' + '9xKmP2vL8nQ4wZ7rT5yB1c' + '";';
assert.equal(scanText(entropySample).findings.length, 1);
assert.equal(scanText(entropySample, { entropyThreshold: 5.0 }).findings.length, 0);

const dedupResult = scanText('const api_key = "' + 'sk-' + 'proj-z9y8x7w6v5u4t3s2r1q0p9o8";');
assert.equal(dedupResult.findings.length, 1);
assert.equal(dedupResult.findings[0].defaultKey, "OPENAI_API");
assert.equal(dedupResult.findings[0].severity, "error");

const cleanSample = [
  'const ignoredJs = "' + 'sk-' + 'proj-a1b2c3d4e5f6g7h8i9j0k1l2"; // kryptenv-ignore',
  'key = "' + 'sk-' + 'proj-a1b2c3d4e5f6g7h8i9j0k1l2" # kryptenv-ignore',
  'const placeholder = "your_super_secret_random_token_12345";',
  'const lowEntropy = "aaaaaaaaaaaaaaaaaaaa";',
  'const notResend = "configure_something_long_enough_12345";',
].join("\n");
assert.equal(scanText(cleanSample).findings.length, 0);

const customResult = scanText('const tok = "myco_9876543210abcdef";', {
  customPatterns: ["\\bmyco_[A-Za-z0-9]{16}", "[invalid("],
});
assert.equal(customResult.findings.length, 1);
assert.equal(customResult.findings[0].defaultKey, "CUSTOM_SECRET");
assert.deepEqual(customResult.invalidPatterns, ["[invalid("]);

console.log("All KryptENV scanner tests passed.");
