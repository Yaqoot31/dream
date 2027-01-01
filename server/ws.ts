import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { verifyToken } from './auth.ts';

export type WsEventType =
  | 'connected'
  | 'presence:update'
  | 'listing:created'
  | 'listing:updated'
  | 'listing:deleted'
  | 'booking:created'
  | 'booking:updated'
  | 'order:created'
  | 'order:updated'
  | 'offer:updated'
  | 'dispatch:updated'
  | 'pos:updated'
  | 'bank:updated'
  | 'message:created'
  | 'notification:created'
  | 'audit:created'
  | 'config:updated';

export interface WsEnvelope {
  id: string;
  event: WsEventType;
  payload: unknown;
  timestamp: string;
}

interface ClientMeta {
  ws: WebSocket;
  userId?: string;
  role?: string;
  room?: string;
}

class RealtimeHub {
  private wss: WebSocketServer | null = null;
  private clients = new Set<ClientMeta>();

  attach(server: HttpServer) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws) => {
      const meta: ClientMeta = { ws };
      this.clients.add(meta);

      this.send(ws, {
        id: `conn-${Date.now()}`,
        event: 'connected',
        payload: { onlineCount: this.clients.size },
        timestamp: new Date().toISOString(),
      });
      this.broadcastPresence();

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(String(raw));
          if (msg.type === 'auth' && typeof msg.token === 'string') {
            const payload = verifyToken(msg.token);
            if (payload) {
              meta.userId = payload.sub;
              meta.role = payload.role;
            }
          }
          if (msg.type === 'join' && typeof msg.room === 'string') {
            meta.room = msg.room.slice(0, 80);
          }
          if (msg.type === 'ping') {
            ws.send(JSON.stringify({ event: 'pong', timestamp: new Date().toISOString() }));
          }
        } catch {
          // ignore malformed client frame
        }
      });

      ws.on('close', () => {
        this.clients.delete(meta);
        this.broadcastPresence();
      });

      ws.on('error', () => {
        this.clients.delete(meta);
      });
    });
  }

  getOnlineCount(): number {
    return this.clients.size;
  }

  private send(ws: WebSocket, envelope: WsEnvelope) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(envelope));
    }
  }

  broadcastPresence() {
    this.broadcast('presence:update', { onlineCount: this.clients.size });
  }

  broadcast(event: WsEventType, payload: unknown, opts?: { adminOnly?: boolean; room?: string }) {
    const envelope: WsEnvelope = {
      id: `${event}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      event,
      payload,
      timestamp: new Date().toISOString(),
    };
    for (const client of this.clients) {
      if (client.ws.readyState !== WebSocket.OPEN) continue;
      if (opts?.adminOnly && client.role !== 'admin' && client.role !== 'super_admin' && client.role !== 'moderator') continue;
      if (opts?.room && client.room && client.room !== opts.room) continue;
      this.send(client.ws, envelope);
    }
  }
}

export const realtimeHub = new RealtimeHub();
