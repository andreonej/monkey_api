import React from 'react';

export default function ResponseMeta({ response }) {
  if (!response) return null;

  const { status, statusText = '', time = 0, size = 0 } = response;

  const getStatusClass = (code) => {
    if (code >= 200 && code < 300) return 'success';
    if (code >= 300 && code < 400) return 'redirect';
    if (code >= 400 && code < 500) return 'warning';
    return 'error';
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex items-center gap-md text-xs font-semibold px-md" style={{ color: 'var(--text-secondary)' }}>
      {/* Status */}
      <div className="flex items-center gap-xs">
        <span>Status:</span>
        <span className={`status-badge ${getStatusClass(status)}`}>
          {status} {statusText}
        </span>
      </div>

      {/* Time */}
      <div className="flex items-center gap-xs">
        <span>Time:</span>
        <span style={{ color: 'var(--accent-secondary)' }}>{time} ms</span>
      </div>

      {/* Size */}
      <div className="flex items-center gap-xs">
        <span>Size:</span>
        <span style={{ color: 'var(--accent-primary)' }}>{formatSize(size)}</span>
      </div>
    </div>
  );
}
