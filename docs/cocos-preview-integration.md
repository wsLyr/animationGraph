# Cocos Creator 3.8 实时预览接入清单

编辑器 **不渲染** Spine / 粒子；预览由 **Cocos 预览场景** 执行与正式对局相同的 `PerformancePlayer` + `CocosPerformanceHost`。双方通过 **WebSocket** 同步播放指令与状态。

---

## 架构一览

```text
┌─────────────────────────────┐     ws://127.0.0.1:5173/preview-ws     ┌──────────────────────────────┐
│  apps/editor (React + Vite)  │ ◄──────────────────────────────────► │  Cocos 3.8 预览场景           │
│  - 编排 JSON                 │   play / pause / skip / stop           │  PerformancePreview 组件      │
│  - 流程高亮 / Timeline       │   state / node / timeline / log       │  CocosPerformanceHost         │
└─────────────────────────────┘                                        └──────────────────────────────┘
```

协议类型定义：`packages/schema/src/protocol.ts`  
协议说明：[preview-protocol.md](./preview-protocol.md)

---

## 前置条件

- [ ] **Node.js 18+**
- [ ] **Cocos Creator 3.8**（已能正常运行你的捕鱼工程或独立预览工程）
- [ ] 工程内已有要预览的 **Spine / 音效 / 特效 Prefab**（或愿意先用占位时长跑通流程）

---

## 一、准备 Runtime  bundle（animationGraph 仓库）

### 方式 A：使用仓库已生成的包（最快）

复制整个目录到 Cocos 工程：

`d:\workspace\animationGraph\preview\cocos\`  
→ `你的Cocos工程/assets/performance-preview/`

至少包含：

| 文件 | 作用 |
|------|------|
| `PerformancePreview.ts` | WebSocket 客户端 + 播放调度 |
| `CocosPerformanceHost.ts` | 调 sp / Audio / Prefab |
| `runtime/performance-runtime.js` | 打包好的 schema + runtime（Cocos 脚本 import） |
| `runtime/performance-runtime.d.ts` | 类型提示（可选） |

### 方式 B：修改 Runtime 后重新打包

在 **animationGraph** 根目录：

```bash
# 先编译 TS 包（可选，bundle 会直接打源码）
npx pnpm build

# 生成 performance-runtime.js
npm run build:cocos-runtime
```

然后再拷贝 `preview/cocos/` 到 Cocos 工程。

---

## 二、Cocos 工程内场景搭建

### 1. 导入脚本

- [ ] 将 `performance-preview` 文件夹放入 `assets/`（上述拷贝）
- [ ] 等待 Cocos 编译 TypeScript，无报错（`PerformancePreview` 能搜到）

### 2. 新建预览场景 `PerformancePreviewScene`

建议节点结构：

```text
PerformancePreviewScene
├── Canvas / Camera（按需）
├── StageRoot          ← 表演挂载点（Spine、特效父节点）
│   ├── spine.boss.main    ← 节点名 = 资源库 resourceId（示例）
│   │   └── (sp.Skeleton)
│   └── … 其他 Spine 子节点
└── PerformanceBridge    ← 空节点，挂组件
    └── PerformancePreview (组件)
        ├── editorHost = "127.0.0.1:5173"
        ├── stageRoot → 拖 StageRoot
        └── audioSource → 拖带 AudioSource 的节点（或本节点自动加）
```

- [ ] 创建 `StageRoot`
- [ ] 创建 `PerformanceBridge`，添加组件 **`PerformancePreview`**
- [ ] 在检视器绑定 **stageRoot**、**audioSource**
- [ ] `editorHost` 与编辑器 Vite 端口一致（默认 `127.0.0.1:5173`）

### 3. 设为启动场景（预览用）

- [ ] 在 **项目设置 → 预览** 或运行按钮旁选择 `PerformancePreviewScene` 仅用于联调（勿影响正式入口场景时可单独建轻量工程）

---

## 三、资源与 `resourceId` 对齐

编辑器 JSON 里 `graph.resources[].id` / 节点 `resourceId` 必须能在 Cocos 里解析。

当前 `CocosPerformanceHost` 约定：

| 类型 | 解析方式 |
|------|----------|
| **Spine** | 在 `stageRoot` 下找 **子节点名** = `resourceId`（如 `spine.boss.main`），取 `sp.Skeleton` |
| **音效** | `resources.load(resourceId, AudioClip)` |
| **特效** | `resources.load(resourceId, Prefab)` 后 `instantiate` 挂到 `stageRoot` |

检查项：

- [ ] 示例 Boss 表演中的 id（`spine.boss.main`、`sfx.boss.enter`、`vfx.boss.light` 等）在场景或 `resources` 中有对应实现
- [ ] Spine 动画名与编辑器一致（`enter` / `idle` / `attack` / `win`）
- [ ] 找不到资源时 Host 会 **按配置时长占位**，不会卡死，但日志会提示「未找到…」

后续可在 `CocosPerformanceHost` 里把 `resourceId` → `path` 映射改为读取 `graph.resources[].path`（正式接入时推荐）。

---

## 四、启动联调（顺序很重要）

| 步骤 | 操作 |
|------|------|
| 1 | 在 **animationGraph** 启动编辑器：`cd apps/editor` → `npm run dev` |
| 2 | 浏览器打开 http://localhost:5173/（确认只有一个进程占用 5173） |
| 3 | 打开 **Cocos Creator**，运行 **PerformancePreviewScene**（浏览器或模拟器预览） |
| 4 | 看编辑器右下角 **实时预览**：应显示 **「Cocos Creator」**，日志有「Cocos 预览已连接」 |
| 5 | 在编辑器点 **播放**：Cocos 窗口应执行表演，编辑器流程图 **绿色高亮** 同步 |

若仍显示 **「本地流程预览」**：WebSocket 未连上 → 见下方故障排查。

---

## 五、消息协议速查（Cocos 需实现的行为）

### Cocos 启动后发送

```json
{ "type": "hello", "role": "cocos", "engine": "cocos-creator-3.8" }
{ "type": "ready", "engine": "cocos-creator-3.8" }
```

（已由 `PerformancePreview.ts` 实现。）

### 编辑器 → Cocos

| type | 说明 |
|------|------|
| `play` | `{ graph, context?: { fishId, winMultiplier } }` 整图播放 |
| `pause` / `resume` / `skip` / `stop` | 播放控制 |

### Cocos → 编辑器（建议全部转发，编辑器 UI 已监听）

| type | 说明 |
|------|------|
| `state` | 播放状态 `running` / `completed` / … |
| `node` | `{ nodeId, status }` 节点执行状态 |
| `timeline` | `{ nodeId, time, duration }` Timeline 播放头 |
| `log` | 文本日志 |
| `ended` | `{ state, skipped, error? }` 一次播放结束 |
| `error` | 错误信息 |

实现参考：`preview/cocos/PerformancePreview.ts`

---

## 六、验收清单

- [ ] 未开 Cocos 时，编辑器 **Mock 预览** 正常（流程高亮 + 日志）
- [ ] Cocos 场景运行后，编辑器引擎标识变为 **Cocos Creator**
- [ ] 播放 Boss 示例：Cocos 内 Spine 有变化或日志有 `Spine spine.boss.main / enter`
- [ ] Timeline 阶段编辑器 **播放头** 随 `timeline` 消息移动
- [ ] **暂停 / 继续 / 停止** 双端状态一致
- [ ] 修改编辑器 JSON 后再次播放，Cocos 使用 **最新 graph**（无需重启 Cocos，除非改脚本）

---

## 七、故障排查

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| Port 5173 already in use | 重复 `npm run dev` | 只保留一个编辑器 dev；或改 Vite `strictPort` / 端口 |
| 一直「本地流程预览」 | WS 连不上 | 确认 `editorHost`、防火墙；Cocos 预览是否允许访问本机 WS |
| Cocos 连上无画面 | 节点名 / resources 路径不对 | 对照 `resourceId` 检查场景子节点与 `resources` 目录 |
| 流程有执行无音效 | AudioClip 路径 | 检查 `resources.load` 的 bundle 与路径 |
| 修改 Runtime 不生效 | 未重打 bundle | 执行 `npm run build:cocos-runtime` 并重新拷贝 |

---

## 八、正式对局接入（预览打通之后）

- [ ] 游戏内引入同一套 `@animation-graph/runtime`（或 Cocos 侧 `performance-runtime.js`）
- [ ] 实现 **游戏版 Host**（网络 `waitServer`、真实鱼位、UI 面板），替换 `CocosPerformanceHost` 的 Mock 部分
- [ ] 表演 JSON 从配置 / 服务器下发，**不必改编辑器**
- [ ] 编辑器仅负责产出 JSON；运行时只认 `PerformanceGraph` + Host

---

## 相关文件路径（本仓库）

| 路径 | 说明 |
|------|------|
| [apps/editor/src/preview/playback.ts](../apps/editor/src/preview/playback.ts) | 编辑器 WS + Mock/Cocos 分支 |
| [apps/editor/vite.config.ts](../apps/editor/vite.config.ts) | `/preview-ws` 中继 |
| [preview/cocos/PerformancePreview.ts](../preview/cocos/PerformancePreview.ts) | Cocos 入口组件 |
| [preview/cocos/CocosPerformanceHost.ts](../preview/cocos/CocosPerformanceHost.ts) | 资源播放实现 |
| [preview/cocos/README.md](../preview/cocos/README.md) | 短说明 |

**不需要** 在编辑器引入 Three.js / Pixi；真预览只在 Cocos 中完成。