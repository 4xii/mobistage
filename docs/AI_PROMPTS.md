# AI Coding Prompts for MobiStage (`mobistage`)

Copy and paste any prompt below into **Cursor, Claude Code, Antigravity, Codex, GitHub Copilot**, or any other AI coding assistant.

> **Tip:** Many AI agents can fetch context directly from [`llms.txt`](https://4xii.github.io/mobistage/llms.txt) (or `node_modules/mobistage/llms.txt` after installing).

---

## 1. React Landing Page Hero (iPhone Duo)

```text
Install `mobistage` and `three`, then build a clean landing page hero component using `<PhoneStage />`.
Context: https://4xii.github.io/mobistage/llms.txt

Requirements:
- Parent container has an explicit height of 640px (responsive on mobile: 460px).
- Model: `iphone-duo`, finish: `star-white`, pose: `book`, backdrop: `light`.
- Screen source: `{ type: 'image', url: '/hero-screenshot.png' }`.
- Keep `interactive` and `showStage` enabled so users can orbit and see the circular pedestal floor ring.
- Add two minimal buttons below the stage: "Fold / Unfold" (calls `ref.current?.playFoldDemo()`) and "Reset View" (calls `ref.current?.resetCamera()`).
```

## 2. Interactive Device & Finish Switcher

```text
Add an interactive 3D phone preview widget using `mobistage`.
Context: https://4xii.github.io/mobistage/llms.txt

Requirements:
- Use `DEVICE_LIST` and `getDeviceSpec(model)` from `mobistage` to render model selector buttons (iPhone Duo, iPhone 18 Pro, iPhone 17 Air, etc.).
- Dynamically render color swatch buttons from `spec.finishes`.
- When switching models, automatically reset `finish` to `spec.defaultFinishId`.
- If `spec.isFoldable` is true, show pose buttons from `DUO_POSE_LIST` (`closed`, `book`, `flat-landscape`, `flat-portrait`, `tabletop`, `tent`) and a 0°–180° fold angle slider.
- Support switching backdrop between `light` and `dark`, automatically syncing `lighting` (`studio` / `dark`).
```

## 3. Embed a Live Web App Inside the 3D Phone (`matrix3d` iframe)

```text
Use `<Phone3D />` from `mobistage` to preview my live web app URL inside a 3D iPhone 18 Pro.
Context: https://4xii.github.io/mobistage/llms.txt

Requirements:
- Use `source={{ type: 'url', url: 'https://your-app.example.com' }}`.
- Add a toggle button for `iframeInteractive` so users can switch between orbiting the 3D phone and clicking/scrolling inside the embedded site.
- Include a short note reminding users that sites with `X-Frame-Options: DENY` or restrictive CSP `frame-ancestors` cannot be embedded in an iframe.
```

## 4. Vanilla TS / Vue / Svelte Integration (Zero React)

```text
Integrate `mobistage/core` into my non-React app (Vue 3 / Svelte / Vanilla TS).
Context: https://4xii.github.io/mobistage/llms.txt

Requirements:
- Install `mobistage` and `three` (do NOT install React).
- Import `createPhoneEngine` from `mobistage/core`.
- Mount into a container ref with explicit height (e.g. 600px).
- Use `engine.update(...)` when reactive props (model, finish, foldAngle, source) change.
- Expose a "Download PNG" button using `await engine.captureSnapshot()`.
- Call `engine.dispose()` cleanly in the unmount/cleanup hook.
```

## 5. Video Demo Showcase with Dynamic Island & Snapshot Export

```text
Build a product demo showcase with `<PhoneStage />` from `mobistage` showing an MP4 demo video.
Context: https://4xii.github.io/mobistage/llms.txt

Requirements:
- Model: `iphone-18-pro-max`, finish: `burgundy`, backdrop: `dark`, lighting: `dark`.
- Screen source: `{ type: 'video', url: '/demo.mp4', muted: true, loop: true }`.
- Enable `handTilt` for subtle pointer-reactive parallax.
- Add controls for `dynamicIsland` (`idle` | `compact` | `expanded`) with `liveActivity="music"`.
- Add an "Export PNG" button calling `ref.current?.captureSnapshot({ background: null })` and triggering a file download.
```

## 6. Side-by-Side Light / Dark Mode & RTL Testing

```text
Create a QA preview panel using `<PhoneStage />` from `mobistage` to visually verify my app screenshot in light mode, dark mode, and RTL layout.
Context: https://4xii.github.io/mobistage/llms.txt

Requirements:
- Allow drag-and-drop image upload creating an Object URL (`URL.createObjectURL`), properly revoking URLs on cleanup.
- Toggle `layoutDirection` between `'ltr'` and `'rtl'`.
- Toggle `previewMode` between `'app'`, `'switcher'`, and `'keyboard'`.
- Toggle `statusBarStyle` between `'auto'`, `'light'`, `'dark'`, and `'hidden'`.
```

---

## Author Release Prompt (For Maintainers)

If you maintain this repository, you can publish a new release by telling your AI coding assistant:

```text
Read RELEASING.md and publish a patch release of mobistage.
Run typecheck, build, dry-run check first, then run `pnpm release:patch` once confirmed.
```
