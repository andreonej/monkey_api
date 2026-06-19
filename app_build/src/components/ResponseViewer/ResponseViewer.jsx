import React from 'react';
import useResponseStore from '../../store/responseStore';
import ResponseBody from './ResponseBody';
import ResponseHeaders from './ResponseHeaders';
import ResponseMeta from './ResponseMeta';
import TestResults from './TestResults';
import { Terminal, Code, AlignJustify, Award, AlertCircle } from 'lucide-react';
import RequestResponseConsole from '../Console/RequestResponseConsole';

export default function ResponseViewer() {
  const {
    response,
    error,
    isLoading,
    activeResponseTab,
    setResponseTab,
    testResults,
    consoleLogs
  } = useResponseStore();

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-md" style={{ background: 'var(--bg-secondary)' }}>
        <div className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '50%' }} />
        <div className="text-sm font-semibold animate-pulse" style={{ color: 'var(--text-secondary)' }}>
          Sending request...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-md p-xl" style={{ background: 'var(--bg-secondary)' }}>
        <AlertCircle size={48} style={{ color: 'var(--status-error)', opacity: 0.8 }} />
        <h3 className="text-md font-semibold" style={{ color: 'var(--text-primary)' }}>Request Failed</h3>
        <p className="text-xs text-center mono max-w-[400px]" style={{ color: 'var(--status-error)', background: 'var(--status-error-bg)', padding: '12px', borderRadius: 'var(--radius-lg)' }}>
          {error.message || 'Error occurred while executing HTTP request.'}
        </p>
      </div>
    );
  }

  if (!response) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-sm" style={{ background: 'var(--bg-secondary)', color: 'var(--text-tertiary)' }}>
        <Terminal size={48} style={{ opacity: 0.15 }} />
        <div className="text-sm font-medium">No active response</div>
        <p className="text-xs">Click Send to execute this request</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
      {/* ── Response Top Details Bar ── */}
      <div className="flex items-center justify-between" style={{ height: '40px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-primary)' }}>
        <ResponseMeta response={response} />
      </div>

      {/* ── Tabs selector ── */}
      <div className="tab-list" style={{ background: 'var(--bg-secondary)' }}>
        <button
          className={`tab-item ${activeResponseTab === 'body' ? 'active' : ''}`}
          onClick={() => setResponseTab('body')}
          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          <Code size={13} />
          Body
        </button>
        <button
          className={`tab-item ${activeResponseTab === 'headers' ? 'active' : ''}`}
          onClick={() => setResponseTab('headers')}
          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          <AlignJustify size={13} />
          Headers
        </button>
        <button
          className={`tab-item ${activeResponseTab === 'tests' ? 'active' : ''}`}
          onClick={() => setResponseTab('tests')}
          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          <Award size={13} />
          Tests ({testResults.length})
        </button>
        <button
          className={`tab-item ${activeResponseTab === 'console' ? 'active' : ''}`}
          onClick={() => setResponseTab('console')}
          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          <Terminal size={13} />
          Console ({consoleLogs.length})
        </button>
        <button
          className={`tab-item ${activeResponseTab === 'log' ? 'active' : ''}`}
          onClick={() => setResponseTab('log')}
          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          <Code size={13} />
          Log
        </button>
      </div>

      {/* ── Active Tab Component ── */}
      <div className="flex-1 overflow-hidden">
        {activeResponseTab === 'body' && <ResponseBody body={response.body} />}
        {activeResponseTab === 'headers' && <ResponseHeaders headers={response.headers} />}
        {activeResponseTab === 'tests' && <TestResults testResults={testResults} />}
        {activeResponseTab === 'console' && <ConsoleLogsViewer logs={consoleLogs} />}
        {activeResponseTab === 'log' && <RequestResponseConsole />}
      </div>
    </div>
  );
}

/**
 * ConsoleLogsViewer — Renders pre/post script outputs
 */
function ConsoleLogsViewer({ logs }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
        No script logs. Call `console.log()` in your scripts to output here.
      </div>
    );
  }

  return (
    <div className="p-md mono text-xs h-full overflow-auto flex flex-col gap-xs" style={{ background: 'var(--bg-input)' }}>
      {logs.map((log, idx) => (
        <div key={idx} style={{ color: log.type === 'error' ? 'var(--status-error)' : log.type === 'warn' ? 'var(--status-warning)' : 'var(--text-secondary)' }}>
          <span style={{ color: 'var(--text-tertiary)', marginRight: '8px' }}>[{log.type.toUpperCase()}]</span>
          {log.args.map((arg, aidx) => (
            <span key={aidx} style={{ marginRight: '8px' }}>
              {typeof arg === 'object' ? JSON.stringify(arg) : String(arg)}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
