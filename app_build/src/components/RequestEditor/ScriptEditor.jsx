import React, { useState } from 'react';
import useRequestStore from '../../store/requestStore';

export default function ScriptEditor() {
  const { getActiveRequest, updateRequest } = useRequestStore();
  const activeRequest = getActiveRequest();

  const [activeTab, setActiveTab] = useState('pre'); // 'pre' | 'post' | 'tests'

  if (!activeRequest) return null;

  const scripts = activeRequest.scripts || { preRequest: '', postResponse: '' };
  const tests = activeRequest.tests || '';

  const handlePreScriptChange = (e) => {
    updateRequest({
      scripts: {
        ...scripts,
        preRequest: e.target.value
      }
    });
  };

  const handlePostScriptChange = (e) => {
    updateRequest({
      scripts: {
        ...scripts,
        postResponse: e.target.value
      }
    });
  };

  const handleTestsChange = (e) => {
    updateRequest({
      tests: e.target.value
    });
  };

  return (
    <div className="flex flex-col h-full p-md">
      {/* Sub-tabs */}
      <div className="flex gap-sm mb-md pb-sm" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <button
          className={`tab-item ${activeTab === 'pre' ? 'active' : ''}`}
          onClick={() => setActiveTab('pre')}
          style={{ padding: '4px 12px', fontSize: '0.8rem' }}
        >
          Pre-Request Script
        </button>
        <button
          className={`tab-item ${activeTab === 'post' ? 'active' : ''}`}
          onClick={() => setActiveTab('post')}
          style={{ padding: '4px 12px', fontSize: '0.8rem' }}
        >
          Post-Response Script
        </button>
        <button
          className={`tab-item ${activeTab === 'tests' ? 'active' : ''}`}
          onClick={() => setActiveTab('tests')}
          style={{ padding: '4px 12px', fontSize: '0.8rem' }}
        >
          Tests
        </button>
      </div>

      {/* Code Editor Area */}
      <div className="flex-1 flex flex-col gap-sm">
        {activeTab === 'pre' && (
          <>
            <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Runs before sending the request. Modifies `req` object or sets variables using `monkey.setVar('name', 'value')`.
            </div>
            <textarea
              value={scripts.preRequest || ''}
              onChange={handlePreScriptChange}
              placeholder="// Pre-request script example&#10;const timestamp = Date.now();&#10;req.headers['X-Timestamp'] = timestamp;&#10;monkey.setVar('requestTime', timestamp);"
              className="mono flex-grow w-full p-md"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                resize: 'vertical',
                minHeight: '400px',
                height: 'calc(100vh - 250px)',
                fontSize: '0.88rem',
                lineHeight: '1.6',
                outline: 'none',
                tabSize: 2
              }}
            />
          </>
        )}

        {activeTab === 'post' && (
          <>
            <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Runs after receiving a response. Access `res` (e.g. `res.status`, `res.body`) and set variables.
            </div>
            <textarea
              value={scripts.postResponse || ''}
              onChange={handlePostScriptChange}
              placeholder="// Post-response script example&#10;if (res.status === 200) {&#10;  monkey.setEnvVar('JWT_TOKEN', res.body.token);&#10;  monkey.setVar('authToken', res.body.token);&#10;}"
              className="mono flex-grow w-full p-md"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                resize: 'vertical',
                minHeight: '400px',
                height: 'calc(100vh - 250px)',
                fontSize: '0.88rem',
                lineHeight: '1.6',
                outline: 'none',
                tabSize: 2
              }}
            />
          </>
        )}

        {activeTab === 'tests' && (
          <>
            <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Assert conditions on the response. Test results will be displayed in the Response panel.
            </div>
            <textarea
              value={tests}
              onChange={handleTestsChange}
              placeholder="// Test assertions example&#10;test('Status is 200', () => {&#10;  expect(res.status).toBe(200);&#10;});&#10;test('Response contains token', () => {&#10;  expect(res.body.token).toBeDefined();&#10;});"
              className="mono flex-grow w-full p-md"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                resize: 'vertical',
                minHeight: '400px',
                height: 'calc(100vh - 250px)',
                fontSize: '0.88rem',
                lineHeight: '1.6',
                outline: 'none',
                tabSize: 2
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
