import React from 'react';

export default function ResponseHeaders({ headers }) {
  if (!headers || Object.keys(headers).length === 0) {
    return (
      <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
        No response headers.
      </div>
    );
  }

  return (
    <div className="p-md overflow-auto h-full">
      <table className="w-full text-sm" style={{ borderCollapse: 'collapse', border: '1px solid var(--border-subtle)' }}>
        <thead>
          <tr style={{ background: 'var(--bg-primary)', textAlign: 'left', borderBottom: '1px solid var(--border-default)' }}>
            <th style={{ padding: '8px 12px', color: 'var(--text-tertiary)', fontWeight: '600' }}>Header Name</th>
            <th style={{ padding: '8px 12px', color: 'var(--text-tertiary)', fontWeight: '600' }}>Value</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(headers).map(([key, value]) => (
            <tr key={key} style={{ borderBottom: '1px solid var(--border-subtle)' }} className="hover:bg-surface-hover">
              <td className="mono text-xs font-semibold" style={{ padding: '8px 12px', color: 'var(--text-secondary)', width: '220px' }}>
                {key}
              </td>
              <td className="mono text-xs" style={{ padding: '8px 12px', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                {String(value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
