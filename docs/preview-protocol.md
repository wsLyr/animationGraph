# Cocos 预览桥接协议

编辑器与 Cocos Creator 3.8 预览页通过 `postMessage`（或 WebSocket，消息体相同）通信。

## Channel

所有消息包含字段：

```json
{ "channel": "animation-graph-preview", "type": "..." }
```

## Host → Client（编辑器 → Cocos）

| type | 说明 |
|------|------|
| `load` | 加载 `document`（Performance JSON） |
| `play` | 开始播放，可选 `context`（`winMultiplier`, `fishId`, `isSkip`） |
| `pause` / `resume` | 暂停 / 恢复 |
| `skip` | 请求跳过（Runtime 设置 `context.isSkip`，由 `SkipGate` 节点处理） |
| `stop` | 取消当前 `AbortController` |
| `seek` | 从 `nodeId` 调试播放 |

## Client → Host（Cocos → 编辑器）

| type | 说明 |
|------|------|
| `ready` | 预览场景就绪 |
| `state` | `idle` / `running` / `paused` / `completed` / `cancelled` / `failed` |
| `log` | 运行时日志 |
| `preview_action` | 执行层动作（`playSpine`, `runTimeline` 等），便于编辑器 Mock 对齐 |

## Cocos 侧实现要点

1. 将 `@animation-graph/runtime` 复制或通过 npm link 引入游戏工程。
2. 实现 `PreviewAdapter`（见 `packages/runtime/src/types.ts`），内部调用现有 Spine、音频、粒子、UI API。
3. `runTimeline`：按 `duration` 与 `tracks[].clips` 调度；收到 `signal.abort` 时停止所有轨道并回收资源。
4. `waitServer`：预览环境可 Mock；正式环境等待游戏网络层事件。

## 消息示例

```json
{
  "channel": "animation-graph-preview",
  "type": "play",
  "context": { "winMultiplier": 100, "fishId": 42 }
}
```

```json
{
  "channel": "animation-graph-preview",
  "type": "preview_action",
  "action": "runTimeline",
  "payload": { "duration": 3.5, "tracks": [] }
}
```