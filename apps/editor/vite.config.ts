import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { WebSocketServer, type WebSocket } from 'ws';
import { PREVIEW_WS_PATH } from '../../packages/schema/src/protocol';
import { fileURLToPath, URL } from 'node:url';

function previewBridgePlugin(): Plugin {
  return {
    name: 'preview-bridge',
    configureServer(server) {
      const wss = new WebSocketServer({ noServer: true });
      const editors = new Set<WebSocket>();
      const cocosClients = new Set<WebSocket>();

      const relay = (targets: Set<WebSocket>, data: string) => {
        for (const client of targets) {
          if (client.readyState === client.OPEN) {
            client.send(data);
          }
        }
      };

      server.httpServer?.on('upgrade', (request, socket, head) => {
        const url = request.url ?? '';
        if (!url.startsWith(PREVIEW_WS_PATH)) {
          return;
        }
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      });

      wss.on('connection', (ws) => {
        ws.on('message', (raw) => {
          const text = String(raw);
          let role: string | undefined;
          try {
            const parsed = JSON.parse(text) as { type?: string; role?: string };
            role = parsed.role;
            if (parsed.type === 'hello' && parsed.role === 'editor') {
              editors.add(ws);
              ws.send(JSON.stringify({ type: 'ready', engine: cocosClients.size ? 'cocos' : 'editor-mock' }));
              return;
            }
            if (parsed.type === 'hello' && parsed.role === 'cocos') {
              cocosClients.add(ws);
              relay(editors, JSON.stringify({ type: 'ready', engine: 'cocos' }));
              return;
            }
          } catch {
            ws.send(JSON.stringify({ type: 'error', message: 'invalid preview message' }));
            return;
          }

          if (editors.has(ws) || role === 'editor') {
            relay(cocosClients, text);
            return;
          }
          relay(editors, text);
        });

        ws.on('close', () => {
          editors.delete(ws);
          const hadCocos = cocosClients.delete(ws);
          if (hadCocos && cocosClients.size === 0) {
            relay(editors, JSON.stringify({ type: 'ready', engine: 'editor-mock' }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), previewBridgePlugin()],
  resolve: {
    alias: {
      '@animation-graph/schema': fileURLToPath(new URL('../../packages/schema/src/index.ts', import.meta.url)),
      '@animation-graph/runtime': fileURLToPath(new URL('../../packages/runtime/src/index.ts', import.meta.url)),
    },
  },
  server: {
    // 必须监听 IPv4：Cocos 预览里 WebSocket 使用 ws://127.0.0.1:5173，仅 [::1] 会 ECONNREFUSED
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
});
