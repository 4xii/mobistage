# MobiStage (`mobistage`)

[English](./README.md) | 简体中文

[![npm version](https://img.shields.io/npm/v/mobistage?color=0071e3)](https://www.npmjs.com/package/mobistage)
[![CI](https://github.com/4xii/mobistage/actions/workflows/ci.yml/badge.svg)](https://github.com/4xii/mobistage/actions/workflows/ci.yml)
[![Playground](https://img.shields.io/badge/Playground-GitHub%20Pages-black?logo=github)](https://4xii.github.io/mobistage/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

![MobiStage — 3D iPhone 与折叠屏 iPhone Duo 预览引擎](./apps/studio/public/og-image.png)

开源、解耦的 **3D iPhone 与折叠屏 iPhone Duo 实时手机预览 / 样机引擎**（基于 Three.js）。支持直接放入截图、视频、内置 iOS 风格示例界面，或通过 `matrix3d` 透视 `iframe` 叠加层实时嵌入网页 URL，且核心组件**不捆绑**任何冗余工作台依赖。

- **在线演练场（Playground）：** https://4xii.github.io/mobistage/
- **AI 编程上下文（`llms.txt`）：** https://4xii.github.io/mobistage/llms.txt
- **AI 提示词合集：** [docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md)
- **发布指南（维护者）：** [RELEASING.md](./RELEASING.md)

## 快速开始（AI 编程）

使用 Cursor、Claude Code、Antigravity 或 Codex 时，可直接粘贴以下提示词：

```text
Install `mobistage` and `three`, read https://4xii.github.io/mobistage/llms.txt
(or node_modules/mobistage/llms.txt), and render an interactive 3D iPhone Duo
preview using `<PhoneStage />` inside a 640px-tall container showing my screenshot
at `/screen.png`. Add buttons for Fold/Unfold and Reset View.
```

更多可直接复制的示例（配色切换、实时 URL iframe 预览、Vue / Svelte / Vanilla TS 接入、视频展示、RTL 检查面板等）见 **[docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md)**。

## 安装

```bash
pnpm add mobistage three
# 或: npm install mobistage three
```

> `react` 与 `react-dom`（`>=18`）为可选 peer 依赖，仅在使用 React 封装组件（`mobistage`）时需要。Vanilla TS、Vue、Svelte 或 Solid 请从 `mobistage/core` 引入。

## 独立使用

### React（`<PhoneStage />` / `<Phone3D />`）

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

### 框架无关（Vanilla TS / Vue / Svelte）

```ts
import { createPhoneEngine } from 'mobistage/core';

const engine = createPhoneEngine(document.getElementById('viewport')!, {
  model: 'iphone-18-pro',
  finish: 'glacier',
  lighting: 'studio',
  source: { type: 'video', url: '/demo.mp4' },
});

// 动态更新属性或导出高清 PNG 快照：
engine.update({ model: 'iphone-duo', foldAngle: 120 });
const pngDataUrl = await engine.captureSnapshot();

// 组件卸载时释放资源：
engine.dispose();
```

## 实时网页（`source: { type: 'url' }`）使用说明

- **折叠屏姿态（`iphone-duo`）：** 单平面 `matrix3d` 实时 iframe 无法在半折态（`book`、`tabletop`）沿铰链折弯。在 `url` 模式下未显式指定姿态时，引擎会自动以展开横屏态（`flat-landscape`，180°）启动；若手动折到中间角度，画面会暂停 iframe 并显示柔和的回退提示卡片（`hiddenReason: 'folded-bend'`）。
- **顶部安全区与状态栏：** 在 `<Phone3D />` / `<PhoneStage />` 上开启 `iframeSafeAreaTop`（及可选 `statusBarOverlay`），即可避开灵动岛遮挡页面顶栏。使用 `mobistage/core` 时可直接读取 `onScreenProject` 回调里的 `projection.safeAreaTop`。
- **交互与 3D 旋转切换：** 开启 `iframeInteractive` 后，屏幕内拖拽会响应网页交互而不会触发 3D 旋转，建议搭配「交互 / 3D 旋转」切换按钮。
- **机型筛选：** 可使用 `BAR_DEVICE_LIST` 或 `filterDevices({ includeFoldable: false, allowedModels })` 快速过滤直板机或自定义白名单。
- **零构建 `importmap`：** 组件库构建产物使用无哈希文件名（`core.js`、`PhoneEngine.js`），方便静态托管。

## 支持的机型

| Model ID | 名称 | 特性 |
| :--- | :--- | :--- |
| `iphone-duo` | **iPhone Duo** | 铰链联动折叠屏、弯曲内屏 OLED（`0° → 180°`）、外屏封面显示、6 种苹果 HIG 姿态 |
| `iphone-18-pro` | **iPhone 18 Pro** | 6.3" 比例、紧凑灵动岛、拉丝一体机身（`burgundy`、`glacier`、`silver`、`black`） |
| `iphone-18-pro-max` | **iPhone 18 Pro Max** | 6.9" 比例、紧凑灵动岛、钛铝一体机身 |
| `iphone-17-air` | **iPhone Air** | 5.64 mm 超薄机身、横向单摄药丸模组 |
| `iphone-17-pro` | **iPhone 17 Pro** | 6.3" 比例、全宽相机台面、三摄蓝宝石镜头 |
| `iphone-17-pro-max` | **iPhone 17 Pro Max** | 6.9" 比例、一体锻造机身、超瓷晶背板镶嵌 |
| `iphone-16` | **iPhone 16** | 融色玻璃背板、竖向双摄药丸模组 |

## 目录结构（Monorepo）

```text
packages/phone-3d/   # 可独立发布的 3D 手机预览组件库（mobistage）
  src/core/          # 框架无关的 Three.js 渲染引擎（mobistage/core）
  src/react/         # 纯净的 <Phone3D /> 与 <PhoneStage /> React 封装
apps/studio/         # 交互式 Studio 工作台与 GitHub Pages 在线演练场
docs/                # AI 提示词合集与集成文档
scripts/             # 零依赖发布脚本
.github/workflows/   # CI、GitHub Pages 部署与 npm 自动发布（含 provenance）
```

## 本地开发

```bash
pnpm install
pnpm dev            # 启动 Studio 工作台（http://localhost:5173）
pnpm typecheck      # 全仓库严格 TypeScript 类型检查
pnpm build          # 构建 mobistage（ES/CJS/d.ts）与 Studio 应用
pnpm pack:check     # 预览 npm 发布包内容（不实际发布）
```

## 版本发布

通过推送标签（`v*.*.*`）由 GitHub Actions 自动完成发布。首次配置与一键发布命令（`pnpm release:patch` / `release:minor` / `release:major`）详见 **[RELEASING.md](./RELEASING.md)**。

## 开源协议

[MIT](./LICENSE) © 2026 4xi

> **免责声明：** MobiStage 为独立开源项目，与 Apple Inc. 无任何关联，亦未获其背书或赞助。`iPhone`、`iOS`、`Dynamic Island` 及 `Super Retina XDR` 为 Apple Inc. 的商标。
