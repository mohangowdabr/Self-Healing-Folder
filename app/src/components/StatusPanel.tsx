'use client';

import { useState } from 'react';
import { SystemStatus } from '@/hooks/useWebSocket';

interface StatusPanelProps {
  status: SystemStatus | null;
  connected: boolean;
  onSetWatchPath: (path: string) => void;
}

function formatUptime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export default function StatusPanel({ status, connected, onSetWatchPath }: StatusPanelProps) {
  const [pathInput, setPathInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathInput.trim()) {
      onSetWatchPath(pathInput.trim());
      setPathInput('');
    }
  };

  const health = status?.health || 'error';

  return (
    <div className="card" style={{ height: 'fit-content' }}>
      <div className="card-header">
        <div className="card-title">
          <span className="card-title-icon">🛡️</span>
          System Status
        </div>
      </div>

      {/* Health Indicator */}
      <div className="health-indicator">
        <div className={`health-dot ${health}`} />
        <span className={`health-text ${health}`}>
          {health === 'healthy' ? 'System Healthy' : health === 'healing' ? 'Healing in Progress...' : 'Disconnected'}
        </span>
      </div>

      {/* Watch Path Config */}
      <div className="watch-path-section">
        <div className="watch-path-label">Watch Path</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px', wordBreak: 'break-all' }}>
          {status?.watchPath || '—'}
        </div>
        <form onSubmit={handleSubmit}>
          <div className="watch-path-input-group">
            <input
              className="watch-path-input"
              type="text"
              placeholder="New watch path..."
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
            />
            <button className="watch-path-btn" type="submit">
              Set
            </button>
          </div>
        </form>
      </div>

      {/* Status Details */}
      <div className="status-section">
        <div className="status-row">
          <span className="status-label">Connection</span>
          <span className="status-value" style={{ color: connected ? 'var(--accent-emerald)' : 'var(--accent-red)' }}>
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="status-row">
          <span className="status-label">Files</span>
          <span className="status-value">{status?.fileCount ?? '—'}</span>
        </div>
        <div className="status-row">
          <span className="status-label">Healed</span>
          <span className="status-value" style={{ color: 'var(--accent-emerald)' }}>
            {status?.healCount ?? 0}
          </span>
        </div>
        <div className="status-row">
          <span className="status-label">Events</span>
          <span className="status-value">{status?.eventCount ?? 0}</span>
        </div>
        <div className="status-row">
          <span className="status-label">Uptime</span>
          <span className="status-value">{status ? formatUptime(status.uptime) : '—'}</span>
        </div>
      </div>
    </div>
  );
}
