# Vanir — Tauri v2 Desktop Wrapper (macOS Apple Silicon & Windows x64)

Isolated **Tauri v2** desktop shell for **Vanir (`V11.1.0`)** — keeps the root `package.json` runtime zero-dependency and runs on native macOS WKWebView (`aarch64-apple-darwin`) and Windows WebView2 (`x86_64-pc-windows-msvc`).

## Build on GitHub Actions (Recommended)

Run **Actions → Release Vanir** (or push to `main`) to produce all **4 desktop targets**:
- **macOS Apple Silicon User Release:** `Vanir_11.1.0-vanir_AppleSilicon.dmg` (`Vanir.app` — hardened, SRI-verified, devtools off)
- **macOS Apple Silicon Unrestricted Dev:** `Vanir_11.1.0-vanir_Dev_AppleSilicon.dmg` (`Vanir.app` — devtools enabled, readable `app/`)
- **Windows x64 User Release:** `Vanir_11.1.0-vanir_Windows_x64-setup.exe` + `Vanir_11.1.0-vanir_Windows_Portable_x64.exe` (hardened, SRI-verified, devtools off)
- **Windows x64 Unrestricted Dev:** `Vanir_11.1.0-vanir_Dev_Windows_x64-setup.exe` + `Vanir_11.1.0-vanir_Dev_Windows_Portable_x64.exe` (devtools enabled, readable `app/`)

## Opening Unsigned Builds

GitHub Actions builds unsigned binaries unless code-signing certificates are configured:
- **macOS Gatekeeper:** After dragging **Vanir.app** into **Applications**, run once in Terminal:
  ```zsh
  xattr -cr "/Applications/Vanir.app"
  ```
- **Windows SmartScreen:** Click **More info** → **Run anyway** on first launch.

## Build Locally

Requires **Rust** (`rustup target add aarch64-apple-darwin` or `x86_64-pc-windows-msvc`), platform build tools (Xcode Command Line Tools / MSVC Build Tools), and **Node.js 18+**:
```zsh
cd desktop-tauri
npm install
npm run build:mac      # macOS Release (.app)
npm run build:mac:dev  # macOS Unrestricted Dev (.app + devtools)
npm run build:win      # Windows x64 Release (NSIS)
npm run build:win:dev  # Windows x64 Unrestricted Dev (NSIS + devtools)
```
