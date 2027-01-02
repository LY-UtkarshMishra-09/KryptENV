# KryptENV

Real-time secret scanner, `.env` privacy shield, and AI Ignore Guard for VS Code and the CLI.

[![Version](https://img.shields.io/github/v/tag/LY-UtkarshMishra-09/KryptENV?label=version)](https://github.com/LY-UtkarshMishra-09/KryptENV/releases)
[![npm](https://img.shields.io/npm/v/kryptenv)](https://www.npmjs.com/package/kryptenv)
[![License](https://img.shields.io/github/license/LY-UtkarshMishra-09/KryptENV)](LICENSE)

![KryptENV Demo](https://raw.githubusercontent.com/LY-UtkarshMishra-09/KryptENV/main/media/demo.gif)

## Features

- **Real-Time Secret Detection:** Flags hardcoded credentials (AWS, OpenAI, tokens, high-entropy strings) as you type, open, or save files, with placeholder filtering to minimize false positives.
- **One-Click Quick Fixes:** Move detected secrets straight into `.env` (rewriting the reference in-place) or suppress false positives inline.
- **Privacy Mode:** Mask `.env` values live inside the editor when screen sharing, recording, or streaming.
- **AI Ignore Guard & `.gitignore` Protection:** Automatically detects missing `.env` / `.env.*` rules in `.gitignore` and active AI coding tools—**Cursor** (`.cursorignore`), **Gemini CLI** (`.geminiignore`), **Gemini Code Assist** (`.aiexclude`), **Cline** (`.clineignore`), **Windsurf / Codeium** (`.codeiumignore`), `.aiignore`, and **Claude Code** (`.claude/settings.json` `permissions.deny`).
- **Pre-Commit Git Hook:** Blocks commits containing leaked secrets before they leave your machine.
- **Standalone CLI (`npx kryptenv`):** Run the same scanner in your terminal or CI/CD pipelines with exit codes and JSON output.

## Installation

### VS Code / Open VSX
Search for **KryptENV** in the VS Code Extensions view (or Open VSX) and click **Install**.

### CLI
```bash
npx kryptenv@latest .
```

## CLI Usage

```bash
# Scan the current directory
npx kryptenv .

# Scan a specific path
npx kryptenv src/

# Ignore specific files or folders
npx kryptenv . --ignore leak.js

# Output machine-readable JSON
npx kryptenv . --json
```

**Exit Codes:**
- `0` — Clean (no errors found)
- `1` — Secrets detected
- `2` — Invalid path or execution error

## Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`):

| Command | Description |
| :--- | :--- |
| `KryptENV: Scan Current File` | Scan the active editor document |
| `KryptENV: Scan Workspace` | Scan all workspace files (respects `ignorePaths`, skips binaries and files > 1 MB) |
| `KryptENV: Toggle Privacy Mode` | Mask or reveal values in `.env` files |
| `KryptENV: Protect .env from AI Tools` | Select and patch AI tool ignore configs to block `.env` access |
| `KryptENV: Install Pre-Commit Hook` | Install a Git pre-commit hook to block secret leaks |

## Configuration

| Setting | Default | Description |
| :--- | :--- | :--- |
| `kryptenv.scanOnSave` | `true` | Automatically scan files and verify ignore rules on save |
| `kryptenv.entropyThreshold` | `3.8` | Minimum Shannon entropy for generic high-entropy secret detection |
| `kryptenv.ignorePaths` | `["node_modules", ".git", "dist", "build"]` | Folders or glob patterns excluded from workspace and hook scans |
| `kryptenv.customPatterns` | `[]` | Custom regex rules (requires VS Code Workspace Trust) |
| `kryptenv.aiIgnoreGuard` | `true` | Warn when detected AI coding tool configs do not block `.env` files |

## Development

```bash
npm test
```

Runs all four Node test suites (`scanner`, `privacyMode`, `cli`, and `gitignoreCheck`).

## License

MIT