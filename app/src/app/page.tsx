'use client';

import { useWebSocket } from '@/hooks/useWebSocket';
import StatsBar from '@/components/StatsBar';
import StatusPanel from '@/components/StatusPanel';
import EventStream from '@/components/EventStream';
import FolderTree from '@/components/FolderTree';

export default function Home() {
  const { connected, status, events, tree, setWatchPath } = useWebSocket();

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">🛡️</div>
          <div>
            <div className="header-title">Self-Healing Folder</div>
            <div className="header-subtitle">Real-Time File Monitor</div>
          </div>
        </div>
        <div className="header-status">
          <div className={`connection-badge ${connected ? 'connected' : 'disconnected'}`}>
            <span className="connection-dot" />
            {connected ? 'Live' : 'Offline'}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {/* Stats Bar */}
        <StatsBar
          status={status}
          eventCount={events.length}
          connected={connected}
        />

        {/* Dashboard Grid */}
        <div className="dashboard-grid">
          {/* Left Column — Event Stream */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <EventStream events={events} />
          </div>

          {/* Right Column — Status + Tree */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <StatusPanel
              status={status}
              connected={connected}
              onSetWatchPath={setWatchPath}
            />
            <FolderTree tree={tree} />
          </div>
        </div>
      </main>
    </div>
  );
}
