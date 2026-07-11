import React from 'react';
import useRequestStore from '../../store/requestStore';
import useEnvironmentStore from '../../store/environmentStore';

function interpolate(str, variables = {}) {
  if (typeof str !== 'string') return str;
  return str.replace(/\{\{([^}]+)\}\}/g, (match, varName) => {
    const trimmed = varName.trim();
    return variables[trimmed] !== undefined ? variables[trimmed] : match;
  });
}

function findUnresolvedVariables(str) {
  if (typeof str !== 'string') return [];
  const matches = str.match(/\{\{([^}]+)\}\}/g) || [];
  return matches.map(m => m.replace(/\{\{|\}\}/g, '').trim());
}

export default function RawPreview() {
  const { getActiveRequest } = useRequestStore();
  const { getMergedVariables } = useEnvironmentStore();
  
  const activeRequest = getActiveRequest();
  if (!activeRequest) return null;

  const variables = getMergedVariables();
  const { method = 'GET', url = '', headers = [], auth = { type: 'none' }, body = { type: 'none', content: '' } } = activeRequest.request || {};

  // 1. Resolve URL & Query params
  const interpolatedUrl = interpolate(url, variables);
  
  // Parse URL path and query
  let pathAndQuery = '/';
  let host = 'localhost';
  try {
    if (interpolatedUrl) {
      // Add standard protocol fallback to parse
      const fullUrl = interpolatedUrl.includes('://') ? interpolatedUrl : `http://${interpolatedUrl}`;
      const urlObj = new URL(fullUrl);
      host = urlObj.host;
      pathAndQuery = urlObj.pathname + urlObj.search;
    }
  } catch (err) {
    pathAndQuery = interpolatedUrl || '/';
  }

  // 2. Resolve Headers
  const resolvedHeaders = [];
  
  // Custom headers
  if (Array.isArray(headers)) {
    headers.forEach(h => {
      if (!h.disabled && h.name) {
        resolvedHeaders.push({
          name: interpolate(h.name, variables),
          value: interpolate(h.value || '', variables)
        });
      }
    });
  }

  // Auth Header
  if (auth && auth.type !== 'none') {
    if (auth.type === 'bearer' && auth.token) {
      resolvedHeaders.push({
        name: 'Authorization',
        value: `Bearer ${interpolate(auth.token, variables)}`
      });
    } else if (auth.type === 'basic') {
      const username = interpolate(auth.username || '', variables);
      const password = interpolate(auth.password || '', variables);
      const encoded = btoa(`${username}:${password}`);
      resolvedHeaders.push({
        name: 'Authorization',
        value: `Basic ${encoded}`
      });
    } else if (auth.type === 'apikey' && auth.addTo === 'header' && auth.key && auth.value) {
      resolvedHeaders.push({
        name: interpolate(auth.key, variables),
        value: interpolate(auth.value, variables)
      });
    }
  }

  // Content-Type Header
  let contentType = null;
  if (body && body.type !== 'none') {
    if (body.type === 'json') contentType = 'application/json';
    else if (body.type === 'xml') contentType = 'application/xml';
    else if (body.type === 'html') contentType = 'text/html';
    else if (body.type === 'text') contentType = 'text/plain';
    else if (body.type === 'urlencoded' || body.type === 'form') contentType = 'application/x-www-form-urlencoded';
    else if (body.type === 'form-data' || body.type === 'formdata') contentType = 'multipart/form-data; boundary=---MonkeyAPIBoundary';

    if (contentType) {
      resolvedHeaders.push({ name: 'Content-Type', value: contentType });
    }
  }

  // Host Header
  if (host) {
    resolvedHeaders.unshift({ name: 'Host', value: host });
  }

  // 3. Resolve Body
  let resolvedBody = '';
  if (body && body.type !== 'none') {
    if (body.type === 'json') {
      const content = interpolate(body.content || '', variables);
      try {
        resolvedBody = JSON.stringify(JSON.parse(content), null, 2);
      } catch {
        resolvedBody = content;
      }
    } else if (body.type === 'form-data' || body.type === 'formdata') {
      if (Array.isArray(body.content)) {
        resolvedBody = body.content
          .filter(item => !item.disabled && item.name)
          .map(item => `-----MonkeyAPIBoundary\r\nContent-Disposition: form-data; name="${interpolate(item.name, variables)}"\r\n\r\n${interpolate(item.value || '', variables)}`)
          .join('\r\n') + '\r\n-----MonkeyAPIBoundary--';
      } else if (typeof body.content === 'object' && body.content !== null) {
        resolvedBody = Object.entries(body.content)
          .map(([key, val]) => `-----MonkeyAPIBoundary\r\nContent-Disposition: form-data; name="${interpolate(key, variables)}"\r\n\r\n${interpolate(val || '', variables)}`)
          .join('\r\n') + '\r\n-----MonkeyAPIBoundary--';
      } else {
        resolvedBody = interpolate(body.content || '', variables);
      }
    } else if (body.type === 'urlencoded' || body.type === 'form') {
      if (Array.isArray(body.content)) {
        resolvedBody = body.content
          .filter(item => !item.disabled && item.name)
          .map(item => `${encodeURIComponent(interpolate(item.name, variables))}=${encodeURIComponent(interpolate(item.value || '', variables))}`)
          .join('&');
      } else if (typeof body.content === 'object' && body.content !== null) {
        resolvedBody = Object.entries(body.content)
          .map(([key, val]) => `${encodeURIComponent(interpolate(key, variables))}=${encodeURIComponent(interpolate(val || '', variables))}`)
          .join('&');
      } else {
        resolvedBody = interpolate(body.content || '', variables);
      }
    } else {
      resolvedBody = interpolate(body.content || '', variables);
    }
  }

  // Unresolved variables warnings
  const allRawTexts = [
    url,
    JSON.stringify(headers),
    JSON.stringify(auth),
    typeof body.content === 'string' ? body.content : JSON.stringify(body.content)
  ].join(' ');
  const unresolvedVars = findUnresolvedVariables(allRawTexts).filter(v => variables[v] === undefined);

  return (
    <div className="flex flex-col h-full p-md overflow-hidden animate-fadeIn">
      {unresolvedVars.length > 0 && (
        <div 
          className="mb-md p-sm text-xs rounded animate-pulse" 
          style={{ 
            background: 'rgba(239, 68, 68, 0.1)', 
            border: '1px solid rgba(239, 68, 68, 0.2)', 
            color: 'var(--text-danger, #ef4444)',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div className="font-semibold">⚠️ Unresolved variables detected:</div>
          <div className="flex flex-wrap gap-xs">
            {unresolvedVars.map(v => (
              <span key={v} className="px-xs py-2xs font-mono rounded bg-black/20 text-xs">
                {`{{${v}}}`}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto bg-black/20 rounded p-md font-mono text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {/* Request Line */}
        <div style={{ color: 'var(--accent-secondary)', fontWeight: 'bold' }}>
          {method} {pathAndQuery} HTTP/1.1
        </div>
        
        {/* Headers */}
        {resolvedHeaders.map((h, i) => (
          <div key={i}>
            <span style={{ color: 'var(--accent-primary)' }}>{h.name}</span>: {h.value}
          </div>
        ))}

        {resolvedBody && (
          <>
            <div className="my-sm" style={{ borderBottom: '1px dotted var(--border-subtle)' }} />
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{resolvedBody}</pre>
          </>
        )}
      </div>
    </div>
  );
}
