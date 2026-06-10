import React from 'react';
import useRequestStore from '../../store/requestStore';

export default function AuthEditor() {
  const { getActiveRequest, updateRequest } = useRequestStore();
  const activeRequest = getActiveRequest();

  if (!activeRequest) return null;

  const auth = activeRequest.request?.auth || { type: 'none' };
  const authType = auth.type || 'none';

  const handleTypeChange = (e) => {
    const type = e.target.value;
    let details = { type };
    
    if (type === 'bearer') {
      details.token = '';
    } else if (type === 'basic') {
      details.username = '';
      details.password = '';
    } else if (type === 'apikey') {
      details.key = '';
      details.value = '';
      details.addTo = 'header';
    }

    updateRequest({
      request: { auth: details }
    });
  };

  const handleFieldChange = (field, value) => {
    updateRequest({
      request: {
        auth: {
          ...auth,
          [field]: value
        }
      }
    });
  };

  return (
    <div className="flex flex-col gap-md p-md" style={{ maxWidth: '500px' }}>
      <div className="flex items-center gap-md">
        <label className="text-sm font-semibold" style={{ color: 'var(--text-secondary)', width: '120px' }}>
          Auth Type
        </label>
        <select
          value={authType}
          onChange={handleTypeChange}
          style={{ flex: 1, padding: '6px 12px' }}
        >
          <option value="none">No Auth</option>
          <option value="bearer">Bearer Token</option>
          <option value="basic">Basic Auth</option>
          <option value="apikey">API Key</option>
        </select>
      </div>

      <div className="context-menu-separator" style={{ margin: '8px 0' }} />

      {authType === 'none' && (
        <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
          This request does not use authentication.
        </div>
      )}

      {authType === 'bearer' && (
        <div className="flex flex-col gap-sm">
          <div className="flex items-center gap-md">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)', width: '120px' }}>
              Token
            </label>
            <input
              placeholder="Token (e.g. {{JWT_TOKEN}})"
              value={auth.token || ''}
              onChange={(e) => handleFieldChange('token', e.target.value)}
              className="mono"
              style={{ flex: 1 }}
            />
          </div>
          <p className="text-xs" style={{ color: 'var(--text-tertiary)', marginLeft: '136px' }}>
            Bearer prefix will be added automatically. Supports environment variables.
          </p>
        </div>
      )}

      {authType === 'basic' && (
        <div className="flex flex-col gap-sm">
          <div className="flex items-center gap-md">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)', width: '120px' }}>
              Username
            </label>
            <input
              placeholder="Username"
              value={auth.username || ''}
              onChange={(e) => handleFieldChange('username', e.target.value)}
              className="mono"
              style={{ flex: 1 }}
            />
          </div>
          <div className="flex items-center gap-md">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)', width: '120px' }}>
              Password
            </label>
            <input
              type="password"
              placeholder="Password"
              value={auth.password || ''}
              onChange={(e) => handleFieldChange('password', e.target.value)}
              className="mono"
              style={{ flex: 1 }}
            />
          </div>
        </div>
      )}

      {authType === 'apikey' && (
        <div className="flex flex-col gap-sm">
          <div className="flex items-center gap-md">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)', width: '120px' }}>
              Key
            </label>
            <input
              placeholder="Header/Query Key (e.g. X-API-Key)"
              value={auth.key || ''}
              onChange={(e) => handleFieldChange('key', e.target.value)}
              className="mono"
              style={{ flex: 1 }}
            />
          </div>
          <div className="flex items-center gap-md">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)', width: '120px' }}>
              Value
            </label>
            <input
              placeholder="Value"
              value={auth.value || ''}
              onChange={(e) => handleFieldChange('value', e.target.value)}
              className="mono"
              style={{ flex: 1 }}
            />
          </div>
          <div className="flex items-center gap-md">
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)', width: '120px' }}>
              Add to
            </label>
            <select
              value={auth.addTo || 'header'}
              onChange={(e) => handleFieldChange('addTo', e.target.value)}
              style={{ flex: 1, padding: '6px 12px' }}
            >
              <option value="header">Header</option>
              <option value="query">Query Parameter</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
