import React from 'react';
import useResponseStore from '../../store/responseStore';
import useRequestStore from '../../store/requestStore';
import { History, Clock, ArrowRight, Activity } from 'lucide-react';

export default function ResponseHistory() {
  const { activeTabId } = useRequestStore();
  const { historyByRequest, restoreResponseFromHistory } = useResponseStore();

  const requestHistory = historyByRequest[activeTabId] || [];

  const getStatusColor = (status) => {
    if (status >= 200 && status < 300) return 'var(--text-success, #22c55e)';
    if (status >= 300 && status < 400) return 'var(--accent-secondary, #60a5fa)';
    if (status >= 400 && status < 500) return 'var(--text-warning, #eab308)';
    return 'var(--text-danger, #ef4444)';
  };

  return (
    <div className="flex flex-col h-full p-md overflow-hidden animate-fadeIn">
      <div className="flex items-center gap-xs mb-md pb-xs" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <History size={16} style={{ color: 'var(--text-tertiary)' }} />
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Response History</h3>
        <span className="text-xs" style={{ color: 'var(--text-tertiary)', marginLeft: 'auto' }}>
          {requestHistory.length} entry/ies (max 10)
        </span>
      </div>

      {requestHistory.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-sm text-xs" style={{ color: 'var(--text-tertiary)' }}>
          <Activity size={32} style={{ opacity: 0.3 }} className="animate-pulse" />
          <span>No request execution history found for this request.</span>
          <span>Send a request to start building history.</span>
        </div>
      ) : (
        <div className="flex-grow overflow-auto flex flex-col gap-sm pr-xs">
          {requestHistory.map((entry) => (
            <div
              key={entry.id}
              className="p-sm flex flex-col gap-xs rounded border transition-all"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-sm">
                  <span
                    className="font-bold text-xs"
                    style={{ color: getStatusColor(entry.status) }}
                  >
                    {entry.status}
                  </span>
                  <span className="mono text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {entry.method}
                  </span>
                  <span className="text-xs font-medium truncate" style={{ color: 'var(--text-tertiary)', maxWidth: '200px' }}>
                    {entry.url}
                  </span>
                </div>
                <div className="flex items-center gap-xs text-xs" style={{ color: 'var(--text-tertiary)' }}>
                  <Clock size={12} />
                  <span>{entry.time} ms</span>
                </div>
              </div>

              <div className="flex items-center justify-between mt-xs pt-xs" style={{ borderTop: '1px dotted var(--border-subtle)' }}>
                <span className="text-2xs" style={{ color: 'var(--text-tertiary)' }}>
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
                <button
                  className="btn btn-ghost flex items-center gap-xs text-xs"
                  onClick={() => restoreResponseFromHistory(entry)}
                  style={{
                    padding: '2px 8px',
                    height: '24px',
                    borderColor: 'var(--border-subtle)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  Restore Response
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
