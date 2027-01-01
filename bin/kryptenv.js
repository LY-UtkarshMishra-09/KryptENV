#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { scanText } = require("../src/scanner");

const MAX_SCAN_BYTES = 1024 * 1024;
const DEFAULT_IGNORES = new Set(["node_modules", ".git", "dist", "build"]);

function printHelp() {
  console.log(`Usage: kryptenv [path] [options]

Options:
  --entropy <number>   Minimum Shannon entropy threshold (default: 3.8)
  --ignore <a,b,c>     Comma-separated folder/file names to skip
  --fail-on-warning    Exit with code 1 on warnings (high-entropy hits)
  --json               Output results as JSON
  -h, --help           Show this help message`);
}

function parseArgs(argv) {
  const opts = {
    target: ".",
    entropyThreshold: 3.8,
    ignores: new Set(DEFAULT_IGNORES),
    failOnWarning: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--fail-on-warning") {
      opts.failOnWarning = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--entropy") {
      const val = Number(argv[++i]);
      if (!Number.isFinite(val) || val < 1 || val > 8) {
        throw new Error("--entropy must be a number between 1 and 8");
      }
      opts.entropyThreshold = val;
    } else if (arg === "--ignore") {
      const raw = argv[++i] || "";
      for (const item of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
        opts.ignores.add(item);
      }
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      opts.target = arg;
    }
  }

  return opts;
}

function isEnvFile(filePath) {
  const base = path.basename(filePath);
  return base === ".env" || base.startsWith(".env.");
}

function collectFiles(targetPath, ignores, out = []) {
  const stat = fs.lstatSync(targetPath);
  if (stat.isSymbolicLink()) return out;

  if (stat.isFile()) {
    if (!isEnvFile(targetPath) && stat.size <= MAX_SCAN_BYTES) {
      out.push(targetPath);
    }
    return out;
  }

  if (!stat.isDirectory()) return out;

  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (ignores.has(entry.name)) continue;
    const fullPath = path.join(targetPath, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      collectFiles(fullPath, ignores, out);
    } else if (entry.isFile() && !isEnvFile(fullPath)) {
      try {
        if (fs.statSync(fullPath).size <= MAX_SCAN_BYTES) {
          out.push(fullPath);
        }
      } catch {
      }
    }
  }

  return out;
}

function run(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    console.error(`KryptENV: ${err.message}`);
    return 2;
  }

  if (opts.help) {
    printHelp();
    return 0;
  }

  const root = path.resolve(opts.target);
  if (!fs.existsSync(root)) {
    console.error(`KryptENV: Path not found: ${opts.target}`);
    return 2;
  }

  const files = collectFiles(root, opts.ignores);
  const results = [];
  let errors = 0;
  let warnings = 0;

  for (const file of files) {
    let buf;
    try {
      buf = fs.readFileSync(file);
    } catch {
      continue;
    }
    if (buf.subarray(0, 512).includes(0)) continue;

    const { findings } = scanText(buf.toString("utf8"), {
      entropyThreshold: opts.entropyThreshold,
      customPatterns: [],
    });

    if (findings.length === 0) continue;

    const rel = path.relative(process.cwd(), file) || file;
    for (const f of findings) {
      const severity = f.severity === "warning" ? "warning" : "error";
      if (severity === "warning") warnings++;
      else errors++;

      results.push({
        file: rel.replace(/\\/g, "/"),
        line: f.line + 1,
        column: f.column + 1,
        severity,
        label: f.label,
        suggestedKey: f.defaultKey,
      });
    }
  }

  if (opts.json) {
    console.log(
      JSON.stringify(
        { scannedFiles: files.length, errors, warnings, findings: results },
        null,
        2
      )
    );
  } else if (results.length === 0) {
    console.log(`KryptENV: Clean (${files.length} files scanned).`);
  } else {
    for (const r of results) {
      const tag = r.severity === "warning" ? "WARN " : "ERROR";
      console.log(
        `[${tag}] ${r.file}:${r.line}:${r.column} - ${r.label} (suggested: ${r.suggestedKey})`
      );
    }
    console.log(
      `\nKryptENV: ${errors} error(s), ${warnings} warning(s) across ${files.length} files.`
    );
  }

  if (errors > 0) return 1;
  if (opts.failOnWarning && warnings > 0) return 1;
  return 0;
}

if (require.main === module) {
  process.exit(run());
}

module.exports = { run, parseArgs, collectFiles };