# MobiStage (`mobistage`)

English | [简体中文](./README.zh-CN.md)

[![npm version](https://img.shields.io/npm/v/mobistage?color=0071e3)](https://www.npmjs.com/package/mobistage)
[![CI](https://github.com/4xii/mobistage/actions/workflows/ci.yml/badge.svg)](https://github.com/4xii/mobistage/actions/workflows/ci.yml)
[![Playground](https://img.shields.io/badge/Playground-GitHub%20Pages-black?logo=github)](https://4xii.github.io/mobistage/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

![MobiStage — 3D iPhone & Foldable iPhone Duo Preview Engine](./apps/studio/public/og-image.png)

Open-source, decoupled **3D iPhone & foldable iPhone Duo** real-time preview engine for the web. Drop in screenshots, videos, built-in iOS-inspired screens, or live web URLs (`matrix3d` projective iframe overlay) — with **zero** bloated workbench dependencies bundled inside the core component.

- **Live Playground:** https://4xii.github.io/mobistage/
- **AI Coding Context (`llms.txt`):** https://4xii.github.io/mobistage/llms.txt
- **AI Prompt Library:** [docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md)
- **Release Guide (Authors):** [RELEASING.md](./RELEASING.md)

## Quick Start for AI Coding

Using Cursor, Claude Code, Antigravity, or Codex? Just paste this prompt:

```text
Install `mobistage` and `three`, read https://4xii.github.io/mobistage/llms.txt
(or node_modules/mobistage/llms.txt), and render an interactive 3D iPhone Duo
preview using `<PhoneStage />` inside a 640px-tall container showing my screenshot
at `/screen.png`. Add buttons for Fold/Unfold and Reset View.
```

See more copy-paste recipes (finish switcher, live URL iframe, Vue/Svelte/Vanilla TS, video showcase, RTL QA panel) in **[docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md)**.

## Installation

```bash
pnpm add mobistage three
# or: npm install mobistage three
```

> `react` and `react-dom` (`>=18`) are optional peer dependencies — only required when using the React wrappers (`mobistage`). For Vanilla TS, Vue, Svelte, or Solid, import from `mobistage/core`.

## Standalone Usage

### React (`<PhoneStage />` / `<Phone3D />`)

```tsx
import { useRef } from 'react';
import { PhoneStage, type PhoneEngineHandle } from 'mobistage';

export function MyPreview() {
  const ref = useRef<PhoneEngineHandle>(null);

  return (
    <div style={{ width: '100%', height: 640 }}>
      <PhoneStage
        ref={ref}
        model="iphone-duo"
        finish="star-white"
        pose="book"
        backdrop="light"
        source={{ type: 'image', url: '/my-screen.png' }}
        interactive
      />
    </div>
  );
}
```

### Framework-Agnostic (Vanilla TS / Vue / Svelte)

```ts
import { createPhoneEngine } from 'mobistage/core';

const engine = createPhoneEngine(document.getElementById('viewport')!, {
  model: 'iphone-18-pro',
  finish: 'glacier',
  lighting: 'studio',
  source: { type: 'video', url: '/demo.mp4' },
});

// Dynamically update or capture high-res PNG snapshots:
engine.update({ model: 'iphone-duo', foldAngle: 120 });
const pngDataUrl = await engine.captureSnapshot();

// Clean up on unmount:
engine.dispose();
```

## Live URL (`source: { type: 'url' }`) Notes

- **Foldable poses (`iphone-duo`):** Single-plane `matrix3d` live iframes cannot bend across the hinge during mid-fold poses (`book`, `tabletop`). Initializing `iphone-duo` in `url` mode automatically starts flat (`flat-landscape`, 180°); if manually folded mid-way, MobiStage pauses the iframe and displays a subtle fallback card (`hiddenReason: 'folded-bend'`).
- **Safe-area inset & status bar:** On `<Phone3D />` / `<PhoneStage />`, set `iframeSafeAreaTop` (and optionally `statusBarOverlay`) so the Dynamic Island does not overlap the embedded page's top navbar. In `mobistage/core`, read `projection.safeAreaTop` from `onScreenProject`.
- **Interact vs. 3D Orbit:** When `iframeInteractive` is enabled, dragging inside the screen interacts with the page instead of orbiting the 3D device. Provide a simple mode toggle button (`Interact` / `Orbit 3D`) in your UI.
- **Model filtering:** Use `BAR_DEVICE_LIST` or `filterDevices({ includeFoldable: false, allowedModels })` to restrict selectable models.
- **Zero-build `importmap`:** Library output chunks (`core.js`, `PhoneEngine.js`) are unhashed for simple static hosting.

## Supported Devices

| Model ID | Name | Highlights |
| :--- | :--- | :--- |
| `iphone-duo` | **iPhone Duo** | Articulated hinge, curved inner OLED (`0° → 180°`), outer cover display, 6 Apple HIG poses |
| `iphone-18-pro` | **iPhone 18 Pro** | 6.3" ratio, compact Dynamic Island, brushed unibody (`burgundy`, `glacier`, `silver`, `black`) |
| `iphone-18-pro-max` | **iPhone 18 Pro Max** | 6.9" ratio, compact Dynamic Island, titanium-aluminum unibody |
| `iphone-17-air` | **iPhone Air** | Ultra-thin 5.64 mm profile, horizontal single-camera visor pill |
| `iphone-17-pro` | **iPhone 17 Pro** | 6.3" ratio, full-width plateau, triple sapphire lens optics |
| `iphone-17-pro-max` | **iPhone 17 Pro Max** | 6.9" ratio, forged unibody, Ceramic Shield rear inlay |
| `iphone-16` | **iPhone 16** | Color-infused glass back, dual vertical camera pill |

## Architecture (Monorepo)

```text
packages/phone-3d/   # Publishable standalone library (mobistage)
  src/core/          # Framework-agnostic Three.js engine (mobistage/core)
  src/react/         # Pure <Phone3D /> & <PhoneStage /> React wrappers
apps/studio/         # Interactive Studio workbench & GitHub Pages playground
docs/                # AI prompt recipes & integration guides
scripts/             # Zero-dependency release automation
.github/workflows/   # CI, GitHub Pages deployment, and npm release with provenance
```

## Local Development

```bash
pnpm install
pnpm dev            # Launch Studio workbench (http://localhost:5173)
pnpm typecheck      # Strict TypeScript check across all packages
pnpm build          # Build mobistage (ES/CJS/d.ts) and Studio app
pnpm pack:check     # Verify npm tarball contents without publishing
```

## Publishing a Release

Releases are automated via GitHub Actions on tag push (`v*.*.*`). See **[RELEASING.md](./RELEASING.md)** for the one-time GitHub setup and one-command release workflow (`pnpm release:patch` / `release:minor` / `release:major`).

## License

[MIT](./LICENSE) © 2026 4xi

> **Disclaimer:** MobiStage is an independent open-source project and is not affiliated with, endorsed by, or sponsored by Apple Inc. `iPhone`, `iOS`, `Dynamic Island`, and `Super Retina XDR` are trademarks of Apple Inc.
