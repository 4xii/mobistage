# MobiStage (`@mobistage/3d` + Studio)

Open-source, decoupled **3D iPhone & foldable iPhone Duo** real-time preview engine for the web. Drop in screenshots, videos, built-in iOS-inspired screens, or live web URLs (`matrix3d` projective iframe overlay) — with **zero** bloated workbench dependencies bundled inside the core component.

## Architecture (Decoupled Monorepo)

```text
packages/phone-3d/   # Publishable standalone library (@mobistage/3d)
  src/core/          # Framework-agnostic Three.js engine (@mobistage/3d/core)
  src/react/         # Pure <Phone3D /> & optional <PhoneStage /> React wrappers
apps/studio/         # Decoupled interactive Studio workbench / demo app
```

- **Use only `<Phone3D />`** if you want a clean 3D viewport inside documentation, landing pages, or app builders.
- **Use `@mobistage/3d/core`** directly in Vue, Svelte, Solid, or plain HTML/TS apps.
- **Use `apps/studio`** as a standalone playground for uploading media, testing fold angles, switching finishes/lighting, exporting PNG snapshots, and copying integration snippets.

## Supported Devices

| Model | Highlights |
| :--- | :--- |
| **iPhone Duo** | Articulated metallic hinge, curved flexible inner OLED (`0° → 180°` real-time bend), independent outer cover display, dual rear camera visor bar |
| **iPhone 17 Pro** | 6.3" ratio, full-width titanium camera plateau, triple sapphire lens optics |
| **iPhone 17 Pro Max** | 6.9" ratio, titanium frame, brushed micro-grain side rails |
| **iPhone 17 Air** | Ultra-thin 5.5 mm profile, horizontal single-camera visor pill |
| **iPhone 16** | Color-infused glass back, dual vertical camera pill |

## Quick Start

```bash
pnpm install
pnpm dev         # Launch the decoupled Studio workbench (http://localhost:5173)
pnpm build       # Build @mobistage/3d (ES/CJS/d.ts) and Studio app
pnpm typecheck   # Strict TypeScript check across both packages
```

## Standalone Usage

### React

```tsx
import { Phone3D } from '@mobistage/3d';

export function MyPreview() {
  return (
    <div style={{ width: '100%', height: 640 }}>
      <Phone3D
        model="iphone-duo"
        finish="starlight-ceramic"
        foldAngle={145}
        source={{ type: 'image', url: '/my-screen.png' }}
        interactive
      />
    </div>
  );
}
```

### Framework-Agnostic (Vanilla TS / Vue / Svelte)

```ts
import { createPhoneEngine } from '@mobistage/3d/core';

const engine = createPhoneEngine(document.getElementById('viewport')!, {
  model: 'iphone-17-pro',
  finish: 'white-titanium',
  lighting: 'studio',
  source: { type: 'video', url: '/demo.mp4' },
});

// Switch devices, finishes, fold angles, or capture PNGs dynamically:
engine.update({ model: 'iphone-duo', foldAngle: 120 });
const pngDataUrl = await engine.captureSnapshot();
```
