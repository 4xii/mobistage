# Changelog

All notable changes to `mobistage` and MobiStage Studio are documented in this file.

## [0.3.3] - 2026-12-30

### Changes
- fix: keep live web preview visible and avoid Home Screen card in App Switcher

## [0.3.2] - 2026-12-30

### Changes
- perf: optimize playground frame rate and interaction latency

## [0.3.1] - 2026-12-30

### Changes
- fix: use light iOS browser chrome (status bar + address bar) for live URL previews

## [0.3.0] - 2026-12-30

### Changes
- feat: add share links and fix live URL status bar, HIG guides, and soft keyboard overlays

## [0.2.2] - 2026-12-30

### Changes
- fix: address v0.2.1 live URL feedback (duo fallback, safe-area, aspect fit, unhashed chunks)
- chore(seo): add Google Search Console verification meta tag
- chore(seo): add seamless 180-deg unfolded iPhone Duo og-image banner
- chore(seo): remove temporary og-image banner pending final curated render
- chore(seo): replace og-image.png with real MobiStage iPhone Duo render

## [0.2.1] - 2026-12-30

### Changes
- chore(seo): add OG banner, SEO meta tags, sitemap, robots.txt, keywords & zh-CN README

## [0.2.0] - 2026-12-30

### Changes
- chore: move three to peerDependencies, add unit tests, asset sync & chunk splitting

## [0.1.0] - 2026-12-30

### Added
- Standalone `mobistage` library with React (`<Phone3D />`, `<PhoneStage />`) and framework-agnostic (`mobistage/core`) entrypoints.
- 3D hardware models: `iPhone Duo`, `iPhone 18 Pro`, `iPhone 18 Pro Max`, `iPhone Air`, `iPhone 17 Pro`, `iPhone 17 Pro Max`, and `iPhone 16`.
- Interactive iPhone Duo hinge bending (`0° → 180°`), 6 official Apple HIG poses, optical fold blur, and dual inner/outer display rendering.
- Projective `matrix3d` live web URL iframe overlay with hardware cutout chrome.
- Decoupled Studio workbench (`apps/studio`) with snapshot export and code snippet export.
- AI coding prompt library (`docs/AI_PROMPTS.md`) and `llms.txt` context file.
- Automated GitHub Actions CI, GitHub Pages playground deployment, and npm release workflow with provenance.

### Changed
- Pulled back default camera distances across hero views and iPhone Duo poses so the 3D studio floor pedestal ring is comfortably framed on load.
