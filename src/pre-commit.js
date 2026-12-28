"use strict";

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { scanText } = require("./scanner");

const SKIP_BASENAMES = new Set([
  ".env.example",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
]);

const SKIP_EXT_REGEX = /\.(?:lock|png|jpe?g|gif|webp|ico|pdf|zip|vsix|woff2?)$/i;

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
  } catch {
    return {};
  }
}

function shouldSkipFile(filePath, ignorePaths) {
  const normalized = filePath.replace(/\\/g, "/");
  const base = path.posix.basename(normalized);
  if (SKIP_BASENAMES.has(base) || SKIP_EXT_REGEX.test(base)) return true;

  if (Array.isArray(ignorePaths)) {
    const segments = normalized.split("/");
    for (const entry of ignorePaths) {
      const clean = String(entry).trim().replace(/^\/+|\/+$/g, "");
      if (clean && !clean.includes("*") && !clean.includes("?") && segments.includes(clean)) {
        return true;
      }
    }
  }
  return false;
}

function getStagedAddedLines(ignorePaths) {
  const diff = execFileSync(
    "git",
    ["diff", "--cached", "-U0", "--diff-filter=ACMR", "--no-color"],
    { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }
  );
  if (!diff) return [];

  const added = [];
  let currentFile = null;
  let currentLine = 0;

  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith("+++ ")) {
      if (line === "+++ /dev/null") {
        currentFile = null;
        continue;
      }
      const raw = line.startsWith("+++ b/") ? line.slice(6) : line.slice(4);
      currentFile = raw.replace(/^"|"$/g, "");
      continue;
    }
    if (!currentFile || shouldSkipFile(currentFile, ignorePaths)) continue;
    if (line.startsWith("@@ ")) {
      const match = /\+(\d+)/.exec(line);
      if (match) currentLine = parseInt(match[1], 10);
      continue;
    }
    if (line.startsWith("+")) {
      added.push({ file: currentFile, line: currentLine, text: line.slice(1) });
      currentLine++;
    }
  }
  return added;
}

function main() {
  const config = loadConfig();
  let addedLines;
  try {
    addedLines = getStagedAddedLines(config.ignorePaths);
  } catch (err) {
    console.error("KryptENV pre-commit: failed to read staged diff:", err.message);
    process.exit(1);
  }

  const hits = [];
  for (const entry of addedLines) {
    const { findings } = scanText(entry.text, config);
    for (const f of findings) {
      hits.push({
        file: entry.file,
        line: entry.line,
        label: f.label,
        defaultKey: f.defaultKey,
      });
    }
  }

  if (hits.length > 0) {
    console.error("\nKryptENV blocked this commit — potential secrets detected:\n");
    for (const hit of hits) {
      console.error(`  ${hit.file}:${hit.line}  [${hit.defaultKey}] ${hit.label}`);
    }
    console.error(
      "\nMove secrets to .env, or append // kryptenv-ignore (# kryptenv-ignore) on intentional test lines.\n"
    );
    process.exit(1);
  }
}

main();