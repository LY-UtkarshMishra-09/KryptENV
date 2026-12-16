# KryptENV

Local-first VS Code extension for real-time secret scanning, `.gitignore` verification, and one-click `.env` remediation. KryptENV catches exposed API keys, tokens, database URIs, and high-entropy secrets as you code—then extracts them safely into `.env` inside VS Code's local Extension Host with no external API calls or telemetry.

## Features

- **Real-Time & Workspace Scanning:** Automatically detects secrets on file open and save, or audits your entire repository at once via the status bar or Command Palette.
- **Pattern + Entropy Detection:** Combines high-precision regex rules for major AI and cloud providers with context-aware Shannon entropy analysis (`>= 3.8`) to catch unnamed secrets while skipping common placeholders.
- **One-Click `.env` Quick Fix (`Ctrl+.`):**
  - Prompts for and validates a custom environment variable name.
  - Protects existing `.env` entries by auto-incrementing duplicate names (`OPENAI_API_2`).
  - Appends the secret to `.env` and syncs the blank key (`OPENAI_API=`) to `.env.example`.
  - Replaces the hardcoded string with `process.env.<KEY>` (JS/TS) or `os.getenv("<KEY>")` (Python).
- **`.gitignore` Safety Guard:** Alerts you if `.env` exists in your workspace without being listed in `.gitignore`, with a one-click button to add it.
- **Inline Suppression:** Add `// kryptenv-ignore` (or `# kryptenv-ignore`) on any line to skip intentional test values.

## Supported Secret Patterns

| Provider / Type | Identifier / Format | Default `.env` Key |
| :--- | :--- | :--- |
| **Anthropic** | `sk-ant-api03-...` | `ANTHROPIC_API` |
| **OpenAI** | `sk-...`, `sk-proj-...` | `OPENAI_API` |
| **Google / Gemini** | `AIza...` | `GOOGLE_API` |
| **Groq** | `gsk_...` | `GROQ_API` |
| **Stripe** | `sk_live_...`, `sk_test_...` | `STRIPE_SECRET_KEY` |
| **AWS Access Key** | `AKIA...` | `AWS_ACCESS_ID` |
| **GitHub Token** | `gh[pousr]_...`, `github_pat_...` | `GITHUB_TOKEN` |
| **Slack Token** | `xox[baprs]-...` | `SLACK_TOKEN` |
| **JWT / Supabase** | `eyJ...` | `JWT_KEY` |
| **Database URI** | `mongodb://`, `postgres://`, `mysql://`, `redis://` | `DATABASE_URL` |
| **Private Key** | `-----BEGIN ... PRIVATE KEY-----` | `PRIVATE_KEY` |
| **Generic High-Entropy** | Secret-like variable assignments (entropy `>= 3.8`) | `SECRET_KEY` |

## Usage

1. **Detect:** Open or save any source file. Detected secrets are underlined and counted in the bottom-right **KryptENV** status bar item.
2. **Refactor:** Place your cursor on a flagged secret, press `Ctrl+.` (or click the lightbulb), and select **Move secret to .env**.
3. **Ignore False Positives:**
   ```javascript
   const mockKey = "sk-11112222333344445555666677"; // kryptenv-ignore
   ```

## Commands

| Command | Description |
| :--- | :--- |
| `KryptENV: Scan Workspace` | Scans all non-ignored files in the workspace and updates the status bar counter. |
| `KryptENV: Scan Current File` | Manually triggers a scan on the currently active editor. |

## Installation

### From VS Code Marketplace
Search for **KryptENV** (`LY-UtkarshMishra-09.kryptenv`) in the VS Code Extensions view (`Ctrl+Shift+X`) and click **Install**.

### From `.vsix` Release
1. Download `kryptenv-2.0.0.vsix` from the [GitHub Releases](https://github.com/LY-UtkarshMishra-09/KryptENV/releases) page.
2. Run:
   ```bash
   code --install-extension kryptenv-2.0.0.vsix
   ```

## Source & Issues

Report bugs or request new secret patterns on [GitHub](https://github.com/LY-UtkarshMishra-09/KryptENV).

## License

MIT