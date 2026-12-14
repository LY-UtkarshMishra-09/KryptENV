# KryptEnv

Local-first VS Code extension for real-time secret scanning, `.gitignore` verification, and 1-click `.env` remediation.

## Features

- **Real-Time Secret Scanning:** Automatically detects hardcoded API keys (OpenAI, Stripe, GitHub, AWS) and database URIs on file open and save.
- **1-Click `.env` Remediation:** Replaces flagged secrets with `process.env.KEY` (JS/TS) or `os.getenv("KEY")` (Python) and appends the value to `.env`.
- **`.gitignore` Safety Guard:** Alerts you if `.env` exists in your workspace without being listed in `.gitignore`, with a 1-click button to add it.
- **100% Local:** Runs entirely inside VS Code's local Extension Host with zero external API calls or telemetry.

## Installation (via `.vsix`)

1. Download the latest `kryptenv-x.x.x.vsix` file from the [Releases](../../releases) page.
2. Open VS Code and go to the **Extensions** view (`Ctrl+Shift+X` or `Cmd+Shift+X`).
3. Click the `...` menu in the top-right corner of the Extensions panel and select **Install from VSIX...**.
4. Select the downloaded `.vsix` file and reload VS Code if prompted.

Alternatively, install via CLI:

```bash
code --install-extension kryptenv-0.1.0.vsix