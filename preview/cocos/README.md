# Cocos Creator 3.8 预览接入

编辑器本身不渲染 Spine / 粒子 / Shader。实时预览由 Cocos 场景执行同一份 JSON 和同一套 Runtime。

**完整分步清单（场景结构、资源约定、验收与排错）：**  
[docs/cocos-preview-integration.md](../../docs/cocos-preview-integration.md)

## 快速步骤

1. 在本仓库执行 `npm run build:cocos-runtime`（可选，仓库已带 `runtime/performance-runtime.js`）。
2. 把 `preview/cocos` 拷到 Cocos 项目，例如 `assets/performance-preview/`。
3. 新建预览场景，挂 `PerformancePreview`，绑定 `stageRoot` / `audioSource`。
4. 先启动编辑器：`cd apps/editor && npm run dev`（http://localhost:5173）。
5. 再运行 Cocos 预览场景；编辑器右下角为 `Cocos Creator` 后点播放。

## 模块找不到 `performance-runtime`

1. TypeScript 中写：`from './runtime/performance-runtime.js'`（**必须带 .js 后缀**）。
2. 在资源管理器中选中 `performance-runtime.js`，确保 **不是插件脚本**（`*.meta` 里 `isPlugin: false`）。
3. `PREVIEW_WS_PATH` 为 `/preview-ws`，与编辑器 WebSocket 一致。

## 资源约定

- Spine 节点名建议与配置里的 `resourceId` 一致，例如 `spine.boss.main`。
- 音效和特效默认从 `resources` 按 `resourceId` 加载。
- 找不到资源时，预览会按节点时长占位推进，避免流程卡死。

正式对局接入时，继续复用 `@animation-graph/runtime`，只替换 Host，不必改编辑器。
