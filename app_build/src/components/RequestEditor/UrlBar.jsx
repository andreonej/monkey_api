import React from 'react';
import useRequestStore from '../../store/requestStore';
import useResponseStore from '../../store/responseStore';
import useEnvironmentStore from '../../store/environmentStore';
import useWorkspaceStore from '../../store/workspaceStore';
import { Send, Save, Loader2, Copy, AlertTriangle } from 'lucide-react';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export default function UrlBar() {
  const { getActiveRequest, updateRequest, saveRequest, activeTabId, openTabs, autoSaveEnabled, setAutoSave } = useRequestStore();
  const { sendRequest, isLoading } = useResponseStore();
  const { getMergedVariables, setRuntimeVariables } = useEnvironmentStore();

  const activeRequest = getActiveRequest();
  const currentTab = openTabs.find((t) => t.id === activeTabId);

  if (!activeRequest) return null;

  const { method = 'GET', url = '' } = activeRequest.request || {};
  const requestName = activeRequest.meta?.name || currentTab?.name || 'New Request';

  const variables = getMergedVariables();
  const findUnresolvedVariables = (str) => {
    if (typeof str !== 'string') return [];
    const matches = str.match(/\{\{([^}]+)\}\}/g) || [];
    return matches.map(m => m.replace(/\{\{|\}\}/g, '').trim()).filter(v => variables[v] === undefined);
  };
  const unresolvedUrlVars = findUnresolvedVariables(url);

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
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          placeholder="Enter request URL (e.g. https://api.github.com/users/octocat or {{BASE_URL}}/posts)"
          value={url}
          onChange={handleUrlChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          className="mono flex-1 font-medium"
          style={{
            height: '36px',
            fontSize: '0.88rem',
            paddingRight: unresolvedUrlVars.length > 0 ? '36px' : '12px',
            width: '100%'
          }}
        />
        {unresolvedUrlVars.length > 0 && (
          <div
            className="tooltip"
            data-tooltip={`Unresolved variables: ${unresolvedUrlVars.map(v => `{{${v}}}`).join(', ')}`}
            style={{
              position: 'absolute',
              right: '10px',
              color: '#fbbf24',
              cursor: 'help',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <AlertTriangle size={18} />
          </div>
        )}
      </div>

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
              showToast('Request cloned successfully', 'success');
            } else {
              showToast('Failed to clone request: ' + res.error, 'error');
            }
          } catch (err) {
            showToast('Error: ' + err.message, 'error');
          }
        }}
        disabled={!currentTab?.path}
        style={{ height: '36px' }}
      >
        <Copy size={16} />
      </button>

      {/* Auto-Save Toggle */}
      <label
        className="flex items-center gap-xs text-xs font-semibold cursor-pointer select-none"
        style={{ color: 'var(--text-tertiary)', padding: '0 8px', height: '36px', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)' }}
      >
        <input
          type="checkbox"
          checked={autoSaveEnabled}
          onChange={(e) => setAutoSave(e.target.checked)}
          style={{ width: '14px', height: '14px', margin: 0 }}
        />
        <span>Auto-Save</span>
      </label>

      {/* Save Button */}
      <button
        className="btn btn-ghost flex items-center gap-xs tooltip"
        data-tooltip={autoSaveEnabled ? "Auto-Save Enabled" : "Save Request"}
        onClick={saveRequest}
        disabled={autoSaveEnabled || (currentTab && !currentTab.isDirty)}
        style={{ height: '36px', opacity: (autoSaveEnabled || (currentTab && !currentTab.isDirty)) ? 0.4 : 1 }}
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
