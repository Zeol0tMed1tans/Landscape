# S-Planner Neo — Tauri v2 macOS Apple Silicon Desktop Wrapper

Isolated **Tauri v2 (macOS WKWebView / `aarch64-apple-darwin`)** desktop shell for **S-Planner V10.1.10-NEO** styled after **Claude for macOS** — keeps the root `package.json` zero-dependency and runs on macOS's native Apple Silicon WebKit engine.

## Build on GitHub Actions (Recommended)

Push branch `noema/neo` (or run **Actions → Build S-Planner Neo macOS DMG (Apple Silicon) → Run workflow**) to produce:
- **macOS Apple Silicon (`S-Planner-Neo-macOS-AppleSilicon-DMG`):** `S-Planner-Neo_10.1.10_AppleSilicon.dmg`

## Opening the Unsigned macOS `.dmg`

GitHub Actions builds an unsigned `.dmg` unless Apple Developer certificates are configured. If macOS Gatekeeper warns after dragging **S-Planner Neo.app** into **Applications**, run once in Terminal:

```zsh
xattr -cr "/Applications/S-Planner Neo.app"
```

## Build Locally on Apple Silicon Mac

Requires **Rust** (`rustup target add aarch64-apple-darwin`), **Xcode Command Line Tools**, and **Node.js 18+**:
```zsh
cd desktop-tauri
npm install
npm run build:mac
```
