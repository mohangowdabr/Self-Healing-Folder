'use client';

import { FileEvent } from '@/hooks/useWebSocket';

interface EventStreamProps {
  events: FileEvent[];
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function getEventLabel(type: string): string {
  switch (type) {
    case 'add': return 'Added';
    case 'change': return 'Changed';
    case 'unlink': return 'Deleted';
    case 'healed': return 'Healed ✦';
    case 'addDir': return 'Dir +';
    case 'unlinkDir': return 'Dir −';
    default: return type;
  }
}

function getBadgeClass(type: string): string {
  switch (type) {
    case 'add': return 'badge-add';
    case 'change': return 'badge-change';
    case 'unlink': return 'badge-unlink';
    case 'healed': return 'badge-healed';
    case 'addDir': return 'badge-addDir';
    case 'unlinkDir': return 'badge-unlinkDir';
    default: return '';
  }
}

export default function EventStream({ events }: EventStreamProps) {
  if (events.length === 0) {
    return (
      <div className="card" style={{ minHeight: '400px' }}>
        <div className="card-header">
          <div className="card-title">
            <span className="card-title-icon">⚡</span>
            Live Event Stream
          </div>
          <span className="card-badge" style={{ background: 'var(--accent-cyan-dim)', color: 'var(--accent-cyan)' }}>
            0 events
          </span>
        </div>
        <div className="card-body">
          <div className="event-empty">
            <div className="event-empty-icon">📡</div>
            <p>Waiting for file events...</p>
            <p style={{ fontSize: '12px', marginTop: '8px', color: 'var(--text-muted)' }}>
              Try creating or modifying files in the watched folder
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ minHeight: '400px' }}>
      <div className="card-header">
        <div className="card-title">
          <span className="card-title-icon">⚡</span>
          Live Event Stream
        </div>
        <span className="card-badge" style={{ background: 'var(--accent-cyan-dim)', color: 'var(--accent-cyan)' }}>
          {events.length} events
        </span>
      </div>
      <div className="card-body" style={{ maxHeight: '500px' }}>
        <ul className="event-list">
          {events.map((evt) => (
            <li key={evt.id} className={`event-item type-${evt.type}`}>
              <span className={`event-badge ${getBadgeClass(evt.type)}`}>
                {getEventLabel(evt.type)}
              </span>
              <div className="event-info">
                <div className="event-path">{evt.path}</div>
                <div className="event-time">{formatTime(evt.timestamp)}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
