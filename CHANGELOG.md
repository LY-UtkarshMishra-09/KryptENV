# Changelog

All notable changes to **KryptENV** are documented here.

## [2.4.6] - 2027-01-02

### Fixed
- Replaced `package.json` `"files"` with `.npmignore` to resolve the `@vscode/vsce` packaging conflict with `.vscodeignore` while keeping the npm CLI package clean.

## [2.4.4] - 2027-01-02

### Added
- **AI Ignore Guard:** Detects and patches missing `.env` / `.env.*` protections for Cursor (`.cursorignore`), Gemini CLI (`.geminiignore`), Gemini Code Assist (`.aiexclude`), Cline (`.clineignore`), Windsurf / Codeium (`.codeiumignore`), `.aiignore`, and Claude Code (`.claude/settings.json` `permissions.deny`).
- `KryptENV: Protect .env from AI Tools` command (`kryptenv.protectAiIgnores`) to harden any AI tool config on demand.
- `kryptenv.aiIgnoreGuard` setting to toggle automatic AI config warnings.
- Unit test suite for ignore guards (`test/gitignoreCheck.test.js`).
- Demo GIF embedded in `README.md` and excluded from `.vsix` via `.vscodeignore`.

### Fixed
- `.gitignore` coverage check no longer treats `.env.*` alone as covering `.env`.
- Example env templates (`.env.example`, `.env.sample`, `.env.template`, `.env.dist`, `.env.defaults`) no longer trigger false ignore warnings.
- Malformed `.claude/settings.json` files are safely skipped instead of overwritten.
- Packaging, npm CLI distribution (`files` / `bin`), and release workflow refinements across `2.4.x` patch releases.

## [2.3.0] - 2027-01-02

## [2.4.2] - 2027-01-02

### Added
- **AI Ignore Guard:** Detects and patches missing `.env` / `.env.*` protections for Cursor (`.cursorignore`), Gemini CLI (`.geminiignore`), Gemini Code Assist (`.aiexclude`), Cline (`.clineignore`), Windsurf / Codeium (`.codeiumignore`), `.aiignore`, and Claude Code (`.claude/settings.json` `permissions.deny`).
- `KryptENV: Protect .env from AI Tools` command (`kryptenv.protectAiIgnores`) to harden any AI tool config on demand.
- `kryptenv.aiIgnoreGuard` setting to toggle automatic AI config warnings.
- Unit test suite for ignore guards (`test/gitignoreCheck.test.js`).
- Demo GIF embedded in `README.md`.

### Fixed
- `.gitignore` coverage check no longer treats `.env.*` alone as covering `.env`.
- Example env templates (`.env.example`, `.env.sample`, `.env.template`, `.env.dist`, `.env.defaults`) no longer trigger false ignore warnings.
- Malformed `.claude/settings.json` files are safely skipped instead of overwritten.

## [2.3.0] - 2027-01-02

### Added
- **CLI Mode (`bin/kryptenv.js`):** Standalone secret scanner runnable via `npx kryptenv` with `--ignore`, JSON output, and CI-ready exit codes (`0`, `1`, `2`).
- CLI test suite (`test/cli.test.js`).

## [2.2.0]

### Added
- **Privacy Mode (`kryptenv.togglePrivacyMode`):** Live masking of `.env` secret values inside the editor with dedicated tests (`test/privacyMode.test.js`).
- VS Code Workspace Trust gating and invalid-regex warnings for `kryptenv.customPatterns`.

## [2.0.0]

### Added
- Real-time debounced secret scanning with pattern matching and Shannon entropy detection.
- Workspace scanner with progress reporting, cancellation, binary skipping, and 1 MB file limit.
- One-click Quick Fixes (`Move to .env` and `Ignore line`).
- Pre-commit Git hook installer (`kryptenv.installHook`) and `.gitignore` protection.
- Status bar issue counter.

## [2.1.15] - 2026-12-31

### Changed
- Synced `CHANGELOG.md` through `v2.1.15` and finalized release housekeeping.

## [2.1.14] - 2026-12-31

### Fixed
- Fixed `package.json` test script (`node test/scanner.test.js`).
- Moved `contributes.icons` out of `configuration.properties` to top-level `contributes` and pointed `kryptenv-logo` to `./media/kryptenv.woff` (`\e901`).

## [2.1.13] - 2026-12-31

### Fixed
- Resized root `icon.png` to 256x256 to stay under the 1024 KB Marketplace icon size limit.

## [2.1.12] - 2026-12-31

### Added
- Added custom monochrome `KryptENV` status bar icon font (`media/kryptenv.woff`).
- Added `src/statusBar.js` with clean, warning (high-entropy), and error (secret detected) states and workspace-scan tooltips.

### Changed
- Refactored `extension.js` to use `src/statusBar.js` and skip `.gitignore` checks for files outside an open workspace.
- Updated `src/gitignoreCheck.js` to recognize nested and wildcard `.env` entries.
- Migrated `.github/workflows/publish.yml` to OIDC Trusted Publishing for VS Code Marketplace and Open VSX.
- Moved `icon.png` to the repository root, isolated runtime UI assets in `media/`, and tightened `.vscodeignore` and `.gitignore`.

## [2.1.4]

### Changed
- Maintenance and publishing updates prior to the custom icon and Trusted Publishing migration.

## [2.1.3] - 2026-12-29

### Added
- GitHub Actions release workflow (`.github/workflows/publish.yml`) to run tests, package the `.vsix`, and publish `v*` tags to the VS Code Marketplace (Trusted Publishing) and Open VSX (`OPEN_VSX_TOKEN`).

## [2.1.0] - 2026-12-28

### Added
- Settings: `kryptenv.entropyThreshold`, `kryptenv.ignorePaths`, `kryptenv.customPatterns`, `kryptenv.scanOnSave`.
- 2026 secret prefixes: OpenRouter, Supabase `sb_secret_`, Hugging Face, Resend, Perplexity, Fireworks AI, LangSmith.
- Multi-language Quick Fixes (`Go`, `Rust`, `Java`, `Python`, `JS/TS`) and `Ignore this line` (`kryptenv-ignore`).
- Local pre-commit hook installer (`KryptENV: Install Pre-Commit Hook`) via shared `src/scanner.js`.
- Unit tests (`npm test`) and Workspace Trust gating for custom regexes and hook install.

## [2.0.0] - 2026-12-16

### Added
- **VS Code Marketplace Release:** Initial public release on the Visual Studio Marketplace (`LY-UtkarshMishra-09.kryptenv`).
- **Extension Icon:** Added geometric brand icon (`icon.png`) for Marketplace and Extensions view listings.

### Fixed
- **Command Palette Registration:** Fixed command ID casing (`kryptenv.scanWorkspace`) in `package.json` so workspace scanning triggers properly from the Command Palette.

### Changed
- Updated `README.md` and `CHANGELOG.md` with full secret pattern tables and Marketplace installation instructions.

## [1.5.0] - 2026-12-16

### Added
- **Shannon Entropy Scanner:** Flags high-entropy strings (`>= 3.8`) assigned to secret-like variable names (`api_key`, `secret`, `token`, `auth`, `password`, `credential`, `private_key`) as warnings while skipping common placeholders (`http://`, `your_`, `example`, `placeholder`, `changeme`, `dummy`, `test`).
- **Span Deduplication:** Tracks matched character ranges per document so multi-pattern rules do not generate duplicate diagnostics.

## [1.4.2] - 2026-12-16

### Added
- **Expanded Secret Pattern Library:** Added detection for Anthropic (`sk-ant-api03-`), Stripe (`sk_live_`/`sk_test_`), OpenAI (`sk-`/`sk-proj-`), Groq (`gsk_`), Google/Gemini (`AIza`), GitHub fine-grained tokens (`github_pat_`), Slack (`xox[baprs]-`), JWT/Supabase tokens (`eyJ...`), MySQL/Redis database URIs, and PEM/OpenSSH private keys.

## [1.4.1] - 2026-12-16

### Added
- **Workspace-Wide Scan (`KryptENV: Scan Workspace`):** Scans all non-ignored workspace files with a cancellable progress notification while skipping binary assets, `.git`, `node_modules`, `dist`, and `build`.
- **Live Status Bar Counter:** Displays real-time secret counts (`KryptENV: Clean` or red alert counter) in the bottom-right status bar and triggers a workspace scan on click.
- **Active File Scan Command (`KryptENV: Scan Current File`):** Wired Command Palette handler to rescan the active editor on demand.

### Fixed
- Fixed `providedCodeActionKinds` option key when registering `KryptENVQuickFix`.

## [1.4.0] - 2026-12-16

### Added
- **Custom `.env` Variable Prompt:** Prompts for and validates environment variable names before extracting secrets via Quick Fix.
- **Duplicate Key Protection:** Prevents overwriting existing `.env` keys by auto-incrementing suggested names (e.g., `OPENAI_API_2`).
- **`.env.example` Auto-Sync:** Appends blank key definitions (`KEY_NAME=`) to `.env.example` whenever a new variable is added to `.env`.
- **Inline Suppression:** Supports `// kryptenv-ignore` (or `# kryptenv-ignore`) comments to skip intentional dummy credentials.

## [1.3.0 - 1.3.2] - 2026-12-16

### Added
- Added `.gitignore` and `.vscodeignore` rules to exclude `.vsix` packages, `.env` files, and local metadata from builds.
- Added GitHub repository metadata to `package.json`.

### Changed
- Standardized `KryptENV` branding and casing across diagnostics and documentation.

## [1.1.0] - 2026-12-15

### Fixed
- Unified `KryptENV` diagnostic source and `KryptENV.moveToEnv` command namespace across scanner, Quick Fix, and activation lifecycle.
- Fixed template literal interpolation in diagnostic error messages.

## [1.0.0] - 2026-12-14

### Fixed
- Fixed `main` entry point path in `package.json` (`./extension.js`) and exported `scanDocument` cleanly.

## [0.1.0 - 0.2.1] - 2026-12-14

### Added
- Initial release with real-time scanning on file open and save.
- One-click Quick Fix refactoring (`process.env.<KEY>` for JS/TS and `os.getenv("<KEY>")` for Python).
- Automatic `.gitignore` check with a one-click prompt to append `.env`.

[Unreleased]: https://github.com/LY-UtkarshMishra-09/KryptENV/compare/v2.1.3...HEAD
[2.1.3]: https://github.com/LY-UtkarshMishra-09/KryptENV/compare/v2.1.0...v2.1.3
[2.1.0]: https://github.com/LY-UtkarshMishra-09/KryptENV/releases/tag/v2.1.0