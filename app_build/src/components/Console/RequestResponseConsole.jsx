import React, { useState } from 'react';
import './Console.css';
import useRequestStore from '../../store/requestStore';

export default function RequestResponseConsole() {
  const logs = useRequestStore(state => state.logs);
  const [visible, setVisible] = useState(true);

  return (
    <div className={`request-console ${visible ? 'open' : 'closed'}`}>
      <div className="console-header" onClick={() => setVisible(!visible)}>
        <span>{visible ? '▼' : '▶'} Request / Response Log</span>
        <span className="log-count">{logs.length}</span>
      </div>
      {visible && (
        <div className="console-body">
          {logs.map((log, idx) => (
            <div key={idx} className="log-entry">
              <div className="log-meta">
                <span className="log-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                <span className="log-method">{log.request?.method}</span>
                <span className="log-url">{log.request?.url}</span>
                <span className="log-status">{log.response?.status}</span>
                <span className="log-time-ms">{log.response?.time} ms</span>
              </div>
              <details className="log-details">
                <summary>Details</summary>
                <pre className="log-pre">
{JSON.stringify({ request: log.request, response: log.response }, null, 2)}
                </pre>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
