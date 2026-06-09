'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface FileEvent {
  id: string;
  type: 'add' | 'change' | 'unlink' | 'healed' | 'addDir' | 'unlinkDir';
  path: string;
  fullPath: string;
  timestamp: number;
  action?: string;
}

export interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  depth: number;
  size?: number;
  modified?: number;
  children?: TreeNode[];
}

export interface SystemStatus {
  watchPath: string;
  fileCount: number;
  healCount: number;
  eventCount: number;
  uptime: number;
  health: 'healthy' | 'healing' | 'error';
  tree: TreeNode[];
}

export function useWebSocket() {
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [events, setEvents] = useState<FileEvent[]>([]);
  const [tree, setTree] = useState<TreeNode[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        if (reconnectTimer.current) {
          clearTimeout(reconnectTimer.current);
          reconnectTimer.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case 'status':
              setStatus({
                watchPath: data.watchPath,
                fileCount: data.fileCount,
                healCount: data.healCount,
                eventCount: data.eventCount,
                uptime: data.uptime,
                health: data.health,
                tree: data.tree || [],
              });
              setTree(data.tree || []);
              break;

            case 'event':
              setEvents(prev => [data.event, ...prev].slice(0, 200));
              if (data.fileCount !== undefined) {
                setStatus(prev => prev ? { ...prev, fileCount: data.fileCount } : prev);
              }
              if (data.healCount !== undefined) {
                setStatus(prev => prev ? { ...prev, healCount: data.healCount } : prev);
              }
              break;

            case 'events-history':
              setEvents(data.events || []);
              break;

            case 'tree':
              setTree(data.tree || []);
              break;

            case 'error':
              console.error('[WS Error]', data.message);
              break;
          }
        } catch (err) {
          console.error('Failed to parse WS message:', err);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;
        reconnectTimer.current = setTimeout(() => connect(), 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch (err) {
      console.error('WebSocket connection failed:', err);
      reconnectTimer.current = setTimeout(() => connect(), 3000);
    }
  }, []);

  const send = useCallback((data: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  const setWatchPath = useCallback((path: string) => {
    send({ action: 'set-watch-path', path });
  }, [send]);

  const refreshStatus = useCallback(() => {
    send({ action: 'get-status' });
  }, [send]);

  const refreshTree = useCallback(() => {
    send({ action: 'get-tree' });
  }, [send]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [connect]);

  // Periodic status refresh
  useEffect(() => {
    const interval = setInterval(() => {
      refreshStatus();
      refreshTree();
    }, 5000);
    return () => clearInterval(interval);
  }, [refreshStatus, refreshTree]);

  return {
    connected,
    status,
    events,
    tree,
    setWatchPath,
    refreshStatus,
    refreshTree,
  };
}
