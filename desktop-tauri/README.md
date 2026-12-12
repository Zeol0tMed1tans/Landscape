# Landscape — Tauri v2 macOS Apple Silicon Desktop Wrapper

Isolated **Tauri v2 (macOS WKWebView / `aarch64-apple-darwin`)** desktop shell for **Landscape (16-bit Pixel Academic Flow)** — keeps the root `package.json` runtime zero-dependency and runs on macOS's native Apple Silicon WebKit engine.

## Build on GitHub Actions (Recommended)

Run **Actions → Release Landscape App → Run workflow** (or push to `main`) to produce:
- **macOS Apple Silicon User Release:** `Landscape_10.1.10_AppleSilicon.dmg` (cloaked, SRI-verified, devtools off)
- **macOS Apple Silicon Dev Unrestricted:** `Landscape-Dev_10.1.10_AppleSilicon.dmg` (devtools enabled, unfrozen globals)

## Opening the Unsigned macOS `.dmg`

GitHub Actions builds an unsigned `.dmg` unless Apple Developer certificates are configured. If macOS Gatekeeper warns after dragging **Landscape.app** into **Applications**, run once in Terminal:

```zsh
xattr -cr "/Applications/Landscape.app"
```

## Build Locally on Apple Silicon Mac

Requires **Rust** (`rustup target add aarch64-apple-darwin`), **Xcode Command Line Tools**, and **Node.js 18+**:
```zsh
cd desktop-tauri
npm install
npm run build:mac
```
