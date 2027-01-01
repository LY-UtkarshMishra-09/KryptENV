# KryptENV

Local-first inline secret scanner, `.env` Privacy Mode, `.gitignore` guard, Git pre-commit hook, and one-click `.env` remediation for VS Code.

KryptENV runs entirely offline with zero external dependencies and no network calls.

## Features

- **Real-Time Inline Scanning:** Scans open files on load, while typing (debounced), on save, and across the entire workspace. Automatically skips `.env` files, binary files, files larger than 1 MB, and ignored paths.
- **18 Built-In Secret Patterns:** Detects credentials for Anthropic, OpenRouter, OpenAI, Stripe, Groq, Google/Gemini, Supabase, Hugging Face, Resend, Perplexity, Fireworks AI, LangSmith, AWS, GitHub, Slack, JWTs, Database URIs (MongoDB, PostgreSQL, MySQL, Redis), and PEM private key blocks.
- **Shannon Entropy Detection:** Flags high-entropy assignments (`api_key`, `secret`, `token`, `auth`, `password`, `credential`, `private_key`) as warnings while filtering out common placeholders.
- **Privacy Mode (`.env` Masking):** Masks values inside `.env` and `.env.*` files inline (`••••••••`) during screen shares or recordings while keeping variable names, inline comments, and template files (`.env.example`, `.env.sample`, `.env.template`, `.env.dist`) readable. Toggle via the editor title eye button or the Command Palette.
- **One-Click Quick Fixes:**
  - **Move secret to `.env`:** Appends the secret to `.env`, adds a blank entry to `.env.example`, and replaces the literal inline using language-appropriate syntax (`process.env.KEY` for JS/TS, `os.getenv("KEY")` for Python, `os.Getenv("KEY")` for Go, `std::env::var("KEY").unwrap()` for Rust, `System.getenv("KEY")` for Java).
  - **Ignore this line:** Appends a language-aware `kryptenv-ignore` comment.
- **`.gitignore` Guard:** Warns if a workspace contains `.env` without a matching `.gitignore` rule and offers a one-click fix.
- **Git Pre-Commit Hook:** Installs a standalone Node.js hook at `.git/hooks/pre-commit` that inspects staged additions and blocks commits containing detected secrets.
- **Three-State Status Bar Indicator:** Displays a custom monochrome KryptENV icon with clean, warning (high-entropy), and error (detected secret) states. Clicking the indicator runs a full workspace scan.
- **Workspace Trust Aware:** Disables custom regex patterns and pre-commit hook installation in untrusted workspaces.

## Installation

Install **KryptENV** (`LY-UtkarshMishra-09.kryptenv`) from:

- [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=LY-UtkarshMishra-09.kryptenv)
- [Open VSX Registry](https://open-vsx.org/extension/LY-UtkarshMishra-09/kryptenv)

### Requirements

- VS Code `1.85.0` or higher
- Node.js (required only if using the Git pre-commit hook)

## Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) to run:

| Command | Description |
| --- | --- |
| `KryptENV: Scan Current File` | Scan the active editor file immediately |
| `KryptENV: Scan Workspace` | Scan all eligible files in the current workspace |
| `KryptENV: Install Pre-Commit Hook` | Install or update the standalone `.git/hooks/pre-commit` scanner |
| `KryptENV: Ignore This Line` | Append a `kryptenv-ignore` directive to the current line |
| `KryptENV: Toggle Privacy Mode (.env Masking)` | Toggle inline value masking in `.env*` files |

## Configuration

| Setting | Type | Default | Description |
| --- | --- | --- | --- |
| `kryptenv.privacyModeOnStartup` | `boolean` | `false` | Automatically mask `.env` values when VS Code starts. |
| `kryptenv.entropyThreshold` | `number` | `3.8` | Minimum Shannon entropy (`1`–`8`) required to flag generic secret-like assignments. |
| `kryptenv.ignorePaths` | `string[]` | `["node_modules", ".git", "dist", "build"]` | Folders, filenames, or glob patterns to skip during workspace scans and pre-commit checks. |
| `kryptenv.customPatterns` | `string[]` | `[]` | Additional JavaScript regex source strings to detect as secrets (disabled in untrusted workspaces). |
| `kryptenv.scanOnSave` | `boolean` | `true` | Automatically rescan files and check `.gitignore` on save. |

## Suppressing False Positives

Add `kryptenv-ignore` anywhere on a line to exclude it from both editor diagnostics and the pre-commit hook:

```js
const exampleKey = "sk-proj-testvalue1234567890abcd"; // kryptenv-ignore
```

Supported comment styles for the Quick Fix include `// kryptenv-ignore`, `# kryptenv-ignore`, `/* kryptenv-ignore */`, and `<!-- kryptenv-ignore -->`.

## Development

```bash
# Run test suites
npm test

# Package VSIX locally
npx @vscode/vsce package --no-dependencies
```

Press `F5` in VS Code to launch an Extension Development Host.

## License

MIT. See [LICENSE](LICENSE) for details.