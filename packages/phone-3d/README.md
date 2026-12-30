# `mobistage`

[![npm version](https://img.shields.io/npm/v/mobistage?color=0071e3)](https://www.npmjs.com/package/mobistage)
[![Playground](https://img.shields.io/badge/Playground-GitHub%20Pages-black?logo=github)](https://4xii.github.io/mobistage/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/4xii/mobistage/blob/main/LICENSE)

Standalone, decoupled **3D iPhone & foldable iPhone Duo** real-time preview engine built on Three.js. Supports React (`<Phone3D />`, `<PhoneStage />`) and framework-agnostic usage (`mobistage/core`).

- **Live Playground:** https://4xii.github.io/mobistage/
- **AI Coding Context:** bundled in `node_modules/mobistage/llms.txt` and hosted at https://4xii.github.io/mobistage/llms.txt
- **AI Prompt Recipes:** https://github.com/4xii/mobistage/blob/main/docs/AI_PROMPTS.md

## Install

```bash
pnpm add mobistage three
# or
npm install mobistage three
```

`react` and `react-dom` (`>=18`) are optional peer dependencies (only needed for the React wrappers).

## AI Coding Quick Prompt

```text
Install `mobistage` and `three`, read `node_modules/mobistage/llms.txt`,
and embed an interactive `<PhoneStage model="iphone-duo" finish="star-white" pose="book" />`
inside a 640px container showing `/screen.png`. Add Fold/Unfold and Reset Camera buttons.
```

## React Usage

```tsx
import { PhoneStage } from 'mobistage';

export function Preview() {
  return (
    <div style={{ width: '100%', height: 640 }}>
      <PhoneStage
        model="iphone-duo"
        finish="star-white"
        pose="book"
        backdrop="light"
        source={{ type: 'image', url: '/screen.png' }}
      />
    </div>
  );
}
```

## Vanilla TS / Vue / Svelte Usage

```ts
import { createPhoneEngine } from 'mobistage/core';

const engine = createPhoneEngine(document.getElementById('viewport')!, {
  model: 'iphone-18-pro',
  finish: 'glacier',
  lighting: 'studio',
  source: { type: 'video', url: '/demo.mp4' },
});

engine.update({ model: 'iphone-duo', foldAngle: 120 });
const png = await engine.captureSnapshot();
engine.dispose();
```

## License

MIT © 2026 4xi

> **Disclaimer:** MobiStage is an independent open-source project and is not affiliated with, endorsed by, or sponsored by Apple Inc. `iPhone`, `iOS`, `Dynamic Island`, and `Super Retina XDR` are trademarks of Apple Inc.
