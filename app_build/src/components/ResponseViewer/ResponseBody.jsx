import React from 'react';

export default function ResponseBody({ body }) {
  if (body === null || body === undefined) {
    return (
      <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
        No response body.
      </div>
    );
  }

  let formattedBody = '';
  try {
    if (typeof body === 'object') {
      formattedBody = JSON.stringify(body, null, 2);
    } else {
      // Try to parse string as JSON
      const parsed = JSON.parse(body);
      formattedBody = JSON.stringify(parsed, null, 2);
    }
  } catch (e) {
    // If not JSON, show as plain text
    formattedBody = String(body);
  }

  return (
    <div className="h-full p-md overflow-auto">
      <pre
        className="mono"
        style={{
          fontSize: '0.85rem',
          lineHeight: '1.6',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-all',
          color: 'var(--text-primary)'
        }}
      >
        {formattedBody}
      </pre>
    </div>
  );
}
