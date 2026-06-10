import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function TestResults({ testResults }) {
  if (!testResults || testResults.length === 0) {
    return (
      <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
        No tests run for this request. Define tests in the Scripts & Tests tab.
      </div>
    );
  }

  const passedCount = testResults.filter((r) => r.passed).length;

  return (
    <div className="p-md flex flex-col gap-md h-full overflow-auto">
      {/* Summary */}
      <div className="flex items-center justify-between p-sm" style={{ background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
        <span className="text-sm font-semibold">Test Results Summary</span>
        <span className="text-xs font-semibold">
          {passedCount} / {testResults.length} Passed
        </span>
      </div>

      {/* List */}
      <div className="flex flex-col gap-xs">
        {testResults.map((result, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-xs p-sm"
            style={{
              background: 'var(--bg-input)',
              borderRadius: 'var(--radius-md)',
              borderLeft: `4px solid ${result.passed ? 'var(--status-success)' : 'var(--status-error)'}`
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold flex items-center gap-xs">
                {result.passed ? (
                  <CheckCircle2 size={16} style={{ color: 'var(--status-success)' }} />
                ) : (
                  <XCircle size={16} style={{ color: 'var(--status-error)' }} />
                )}
                {result.name}
              </span>
              <span
                className="text-xs font-bold"
                style={{ color: result.passed ? 'var(--status-success)' : 'var(--status-error)' }}
              >
                {result.passed ? 'PASS' : 'FAIL'}
              </span>
            </div>
            {!result.passed && result.error && (
              <pre
                className="mono text-xs p-xs mt-xs"
                style={{
                  background: 'rgba(255, 118, 117, 0.05)',
                  border: '1px solid rgba(255, 118, 117, 0.1)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--status-error)',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {result.error}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
