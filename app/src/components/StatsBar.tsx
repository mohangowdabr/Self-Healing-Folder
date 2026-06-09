'use client';

import { SystemStatus } from '@/hooks/useWebSocket';

interface StatsBarProps {
  status: SystemStatus | null;
  eventCount: number;
  connected: boolean;
}

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

export default function StatsBar({ status, eventCount, connected }: StatsBarProps) {
  return (
    <div className="stats-bar">
      <div className="stat-card">
        <div className="stat-label">Files Watched</div>
        <div className="stat-value cyan">{status?.fileCount ?? '—'}</div>
        <div className="stat-detail">
          {connected ? 'Live monitoring' : 'Disconnected'}
        </div>
      </div>

      <div className="stat-card heal-card">
        <div className="stat-label">Files Healed</div>
        <div className="stat-value emerald">{status?.healCount ?? 0}</div>
        <div className="stat-detail">Auto-restored</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Events Logged</div>
        <div className="stat-value amber">{eventCount}</div>
        <div className="stat-detail">Total tracked</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Uptime</div>
        <div className="stat-value blue">
          {status ? formatUptime(status.uptime) : '—'}
        </div>
        <div className="stat-detail">
          {status?.health === 'healthy' ? '● System healthy' : status?.health === 'healing' ? '◉ Healing...' : '—'}
        </div>
      </div>
    </div>
  );
}
