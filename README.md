# animationGraph

捕鱼捕获表演工具链：**流程图（React Flow）+ 时间轴（渐进）+ Cocos 实时预览**，数据为声明式 JSON，由 TypeScript Runtime 解释执行。

## 结构

| 包 | 说明 |
|----|------|
| `packages/schema` | Zod 模型、示例 `sampleBossCapture` |
| `packages/runtime` | 表演执行引擎、`PreviewAdapter`、内置节点 Executor |
| `packages/editor` | Vite + React + React Flow 可视化编辑器 |
| `docs/preview-protocol.md` | 编辑器 ↔ Cocos `postMessage` 协议 |

## 快速开始

```bash
pnpm install
pnpm dev          # 启动编辑器 http://localhost:5173
pnpm build        # 构建全部包
pnpm typecheck
```

在编辑器中：**加载示例 → 调整节点 / 连线 → 设置预览倍数 → 播放**（当前为浏览器内 Mock 预览；Cocos 实现 `PreviewAdapter` 后即可替换）。

## 第一阶段能力

- React Flow 节点编辑、导入 / 导出 JSON
- Runtime：`Start` / `End` / `PlaySpine` / `PlaySound` / `SpawnEffect` / `Wait` / `Sequence` / `Parallel` / `Timeline` / `Branch` / `WaitServer` / UI / `SkipGate`
- 取消与跳过骨架（`AbortSignal` + `requestSkip`）
- Timeline 节点：JSON 轨道摘要面板（完整多轨 UI 在第二阶段）

## 接入 Cocos Creator 3.8

1. 在游戏工程中依赖或链接 `@animation-graph/runtime`。
2. 按 [docs/cocos-preview-integration.md](./docs/cocos-preview-integration.md) 搭建 Cocos 预览场景；协议见 [docs/preview-protocol.md](./docs/preview-protocol.md)。
3. 正式对局与预览共用同一套 JSON 与 Runtime，仅注册游戏特有节点即可。

## 美术粒度（当前）

**A. 表演流程级**：组合已有 Spine / 特效 / 音效 / UI，不在编辑器内改动画内部细节。