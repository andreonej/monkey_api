import React from 'react';
import useRequestStore from '../../store/requestStore';
import useResponseStore from '../../store/responseStore';
import useEnvironmentStore from '../../store/environmentStore';
import useWorkspaceStore from '../../store/workspaceStore';
import { Send, Save, Loader2, Copy } from 'lucide-react';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export default function UrlBar() {
  const { getActiveRequest, updateRequest, saveRequest, activeTabId, openTabs } = useRequestStore();
  const { sendRequest, isLoading } = useResponseStore();
  const { getMergedVariables, setRuntimeVariables } = useEnvironmentStore();

  const activeRequest = getActiveRequest();
  const currentTab = openTabs.find((t) => t.id === activeTabId);

  if (!activeRequest) return null;

  const { method = 'GET', url = '' } = activeRequest.request || {};
  const requestName = activeRequest.meta?.name || currentTab?.name || 'New Request';

  const handleMethodChange = async (e) => {
    updateRequest({
      request: { method: e.target.value }
    });
    await saveRequest();
  };

  const handleUrlChange = (e) => {
    updateRequest({
      request: { url: e.target.value }
    });
  };

  const handleNameChange = (e) => {
    updateRequest({
      meta: { name: e.target.value || 'New Request' }
    });
  };

  const handleSend = async () => {
    const variables = getMergedVariables();
    const result = await sendRequest(activeRequest, variables);
    if (result && result.success && result.variables) {
      setRuntimeVariables(result.variables);
    }
  };

  const getMethodColorClass = (m) => {
    return m.toLowerCase();
  };

  return (
    <div className="flex items-center gap-sm p-md" style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
      {/* Request Name */}
      <input
        placeholder="Request name"
        value={requestName}
        onChange={handleNameChange}
        className="font-medium"
        style={{
          width: '170px',
          height: '36px',
          fontSize: '0.85rem',
        }}
      />

      {/* Method Selector */}
      <select
        value={method}
        onChange={handleMethodChange}
        className={`mono font-bold text-center method-badge ${getMethodColorClass(method)}`}
        style={{
          width: '100px',
          height: '36px',
          padding: '4px 10px',
          fontSize: '0.85rem',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          cursor: 'pointer'
        }}
      >
        {METHODS.map((m) => (
          <option key={m} value={m} style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontWeight: 'bold' }}>
            {m}
          </option>
        ))}
      </select>

      {/* URL Input */}
      <input
        placeholder="Enter request URL (e.g. https://api.github.com/users/octocat or {{BASE_URL}}/posts)"
        value={url}
        onChange={handleUrlChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSend();
        }}
        className="mono flex-1 font-medium"
        style={{ height: '36px', fontSize: '0.88rem' }}
      />

      {/* Clone Button */}
      <button
        className="btn btn-ghost flex items-center gap-xs tooltip"
        data-tooltip="Clone Request"
        onClick={async () => {
          try {
            const sourcePath = currentTab?.path;
            if (!sourcePath) return;
            const res = await window.monkeyApi.import.cloneRequest({
              sourcePath,
              targetPath: sourcePath.substring(0, sourcePath.lastIndexOf('\\')) || sourcePath.substring(0, sourcePath.lastIndexOf('/'))
            });
            if (res.success) {
              const { refreshProject } = useWorkspaceStore.getState();
              await refreshProject();
            } else {
              alert('Failed to clone request: ' + res.error);
            }
          } catch (err) {
            alert('Error: ' + err.message);
          }
        }}
        disabled={!currentTab?.path}
        style={{ height: '36px' }}
      >
        <Copy size={16} />
      </button>

      {/* Save Button */}
      <button
        className="btn btn-ghost flex items-center gap-xs tooltip"
        data-tooltip="Save Request"
        onClick={saveRequest}
        disabled={currentTab && !currentTab.isDirty}
        style={{ height: '36px', opacity: currentTab?.isDirty ? 1 : 0.5 }}
      >
        <Save size={16} />
      </button>

      {/* Send Button */}
      <button
        className="btn btn-primary flex items-center gap-xs"
        onClick={handleSend}
        disabled={isLoading}
        style={{ height: '36px', minWidth: '90px' }}
      >
        {isLoading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Send size={16} />
        )}
        Send
      </button>
    </div>
  );
}
