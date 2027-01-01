import { useEffect, useRef, useState } from 'react';
import { getSessionToken } from './api';

export interface RealtimeMessage {
  id: string;
  event: string;
  payload: unknown;
  timestamp: string;
}

export function useRealtime(
  onEvent: (msg: RealtimeMessage) => void,
  activeRoom?: string,
  authVersion = 0
) {
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const handlerRef = useRef(onEvent);
  const wsRef = useRef<WebSocket | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    handlerRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    let closed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closed) return;
        setConnected(true);
        const token = getSessionToken();
        if (token) ws.send(JSON.stringify({ type: 'auth', token }));
        if (activeRoom) ws.send(JSON.stringify({ type: 'join', room: activeRoom }));
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as RealtimeMessage;
          if (msg.id && seenIdsRef.current.has(msg.id)) return;
          if (msg.id) {
            seenIdsRef.current.add(msg.id);
            if (seenIdsRef.current.size > 300) {
              const first = seenIdsRef.current.values().next().value;
              if (first) seenIdsRef.current.delete(first);
            }
          }
          if (
            (msg.event === 'connected' || msg.event === 'presence:update') &&
            typeof (msg.payload as { onlineCount?: number })?.onlineCount === 'number'
          ) {
            setOnlineCount((msg.payload as { onlineCount: number }).onlineCount);
          }
          handlerRef.current(msg);
        } catch {
          // ignore invalid frame
        }
      };

      ws.onclose = () => {
        if (closed) return;
        setConnected(false);
        timer = setTimeout(connect, 2500);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [activeRoom, authVersion]);

  return { connected, onlineCount };
}
