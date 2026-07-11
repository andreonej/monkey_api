import React, { useState, useEffect } from 'react';
import useRequestStore from '../../store/requestStore';
import { Trash2 } from 'lucide-react';
import { useToast } from '../UI/ToastProvider';

export default function BodyEditor() {
  const { getActiveRequest, updateRequest, activeTabId } = useRequestStore();
  const { showToast } = useToast();
  const activeRequest = getActiveRequest();

  if (!activeRequest) return null;

  const body = activeRequest.request?.body || { type: 'none', content: '' };
  const bodyType = body.type || 'none';
  const content = body.content || '';

  // Utility to parse/normalize content into list structure
  const getKVList = (rawContent) => {
    if (Array.isArray(rawContent)) {
      const list = rawContent.map(item => ({
        key: item.name || '',
        value: item.value || '',
        disabled: !!item.disabled,
      }));
      return [...list, { key: '', value: '', disabled: false }];
    }
    if (typeof rawContent === 'object' && rawContent !== null) {
      const list = Object.entries(rawContent).map(([k, v]) => ({
        key: k,
        value: v,
        disabled: false,
      }));
      return [...list, { key: '', value: '', disabled: false }];
    }
    if (typeof rawContent === 'string' && rawContent.trim()) {
      // Try urlencoded parsing
      if (rawContent.includes('=') && !rawContent.includes('\n')) {
        try {
          const params = new URLSearchParams(rawContent);
          const list = [];
          for (const [k, v] of params.entries()) {
            list.push({ key: k, value: v, disabled: false });
          }
          return [...list, { key: '', value: '', disabled: false }];
        } catch {}
      }
      // Try newline parser
      const lines = rawContent.split('\n');
      const list = [];
      for (const line of lines) {
        if (line.includes('=')) {
          const idx = line.indexOf('=');
          const k = line.substring(0, idx).trim();
          const v = line.substring(idx + 1).trim();
          list.push({ key: k, value: v, disabled: false });
        }
      }
      if (list.length > 0) {
        return [...list, { key: '', value: '', disabled: false }];
      }
    }
    return [{ key: '', value: '', disabled: false }];
  };

  const [list, setList] = useState(() => getKVList(content));

  useEffect(() => {
    setList(getKVList(content));
  }, [activeTabId, bodyType]);

  const handleTypeChange = (e) => {
    const type = e.target.value;
    // Set default content structure depending on type
    const newContent = (type === 'form-data' || type === 'urlencoded') ? [] : '';
    updateRequest({
      request: {
        body: {
          type,
          content: newContent
        }
      }
    });
  };

  const handleContentChange = (e) => {
    updateRequest({
      request: {
        body: {
          ...body,
          content: e.target.value
        }
      }
    });
  };

  const saveList = (updatedList) => {
    const arr = [];
    for (const item of updatedList) {
      if (item.key.trim() || item.value.trim()) {
        arr.push({
          name: item.key.trim(),
          value: item.value,
          disabled: !!item.disabled,
        });
      }
    }
    updateRequest({
      request: {
        body: {
          ...body,
          content: arr
        }
      }
    });
  };

  const handleChange = (idx, field, value) => {
    const updated = [...list];
    updated[idx][field] = value;

    if (idx === list.length - 1 && (updated[idx].key || updated[idx].value)) {
      updated.push({ key: '', value: '', disabled: false });
    }

    setList(updated);
    saveList(updated);
  };

  const handleRemove = (idx) => {
    const updated = list.filter((_, i) => i !== idx);
    if (updated.length === 0 || updated[updated.length - 1].key !== '' || updated[updated.length - 1].value !== '') {
      updated.push({ key: '', value: '', disabled: false });
    }
    setList(updated);
    saveList(updated);
  };

  const handleFormat = () => {
    if (bodyType === 'json') {
      try {
        const formatted = JSON.stringify(JSON.parse(content), null, 2);
        updateRequest({
          request: {
            body: {
              ...body,
              content: formatted
            }
          }
        });
      } catch (err) {
        showToast('Invalid JSON: ' + err.message, 'error');
      }
    } else if (bodyType === 'xml') {
      try {
        let formatted = '';
        let reg = /(>)(<)(\/*)/g;
        let xml = content.replace(reg, '$1\r\n$2$3');
        let pad = 0;
        xml.split('\r\n').forEach((node) => {
          let indent = 0;
          if (node.match(/.+<\/\w[^>]*>$/)) {
            indent = 0;
          } else if (node.match(/^<\/\w/)) {
            if (pad !== 0) {
              pad -= 1;
            }
          } else if (node.match(/^<\w([^>]*[^\/])?>$/)) {
            indent = 1;
          } else {
            indent = 0;
          }

          let padding = '';
          for (let i = 0; i < pad; i++) {
            padding += '  ';
          }
          formatted += padding + node + '\r\n';
          pad += indent;
        });
        updateRequest({
          request: {
            body: {
              ...body,
              content: formatted.trim()
            }
          }
        });
      } catch (err) {
        showToast('Failed to format XML: ' + err.message, 'error');
      }
    }
  };

  const isTableType = bodyType === 'form-data' || bodyType === 'urlencoded';

  return (
    <div className="flex flex-col h-full p-md">
      {/* Body Type Header */}
      <div className="flex items-center gap-md mb-md pb-sm" style={{ borderBottom: '1px solid var(--border-subtle)', width: '100%' }}>
        <label className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
          Body Type
        </label>
        <select
          value={bodyType}
          onChange={handleTypeChange}
          style={{ padding: '4px 10px', fontSize: '0.8rem' }}
        >
          <option value="none">No Body (none)</option>
          <option value="json">JSON (application/json)</option>
          <option value="form-data">Multipart Form (form-data)</option>
          <option value="urlencoded">URL Encoded (x-www-form-urlencoded)</option>
          <option value="text">Text (text/plain)</option>
          <option value="xml">XML (application/xml)</option>
        </select>

        {(bodyType === 'json' || bodyType === 'xml') && (
          <button
            className="btn btn-ghost"
            style={{ padding: '4px 10px', fontSize: '0.8rem', marginLeft: 'auto', border: '1px solid var(--border-subtle)' }}
            onClick={handleFormat}
          >
            Format
          </button>
        )}
      </div>

      {/* Editor Content */}
      <div className="flex-1 min-h-[250px] flex flex-col overflow-hidden">
        {bodyType === 'none' ? (
          <div className="flex-1 flex items-center justify-center text-xs" style={{ color: 'var(--text-tertiary)' }}>
            This request does not send a body.
          </div>
        ) : isTableType ? (
          <div className="flex-grow overflow-auto flex flex-col gap-xs pr-xs">
            <div className="flex items-center gap-sm text-xs font-semibold pb-xs" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-tertiary)' }}>
              <div style={{ width: '20px' }}></div>
              <div style={{ flex: 1 }}>Key</div>
              <div style={{ flex: 1 }}>Value</div>
              <div style={{ width: '32px' }} />
            </div>

            {list.map((item, idx) => (
              <div key={idx} className="flex items-center gap-sm">
                <input
                  type="checkbox"
                  checked={!item.disabled}
                  onChange={(e) => {
                    const updated = [...list];
                    updated[idx].disabled = !e.target.checked;
                    setList(updated);
                    saveList(updated);
                  }}
                />
                <input
                  placeholder="Key"
                  value={item.key}
                  onChange={(e) => handleChange(idx, 'key', e.target.value)}
                  className="mono text-xs"
                  style={{ flex: 1, padding: '4px 8px' }}
                />
                <input
                  placeholder="Value"
                  value={item.value}
                  onChange={(e) => handleChange(idx, 'value', e.target.value)}
                  className="mono text-xs"
                  style={{ flex: 1, padding: '4px 8px' }}
                />
                <div style={{ width: '32px', display: 'flex', justifyContent: 'center' }}>
                  {idx < list.length - 1 && (
                    <button
                      className="btn-icon hover:text-danger"
                      style={{ padding: '4px' }}
                      onClick={() => handleRemove(idx)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <textarea
            value={content}
            onChange={handleContentChange}
            placeholder={
              bodyType === 'json'
                ? '{\n  "key": "value"\n}'
                : 'Enter body content...'
            }
            className="mono flex-grow w-full h-full p-md"
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              resize: 'none',
              fontSize: '0.85rem',
              lineHeight: '1.6',
              outline: 'none',
              tabSize: 2
            }}
          />
        )}
      </div>
    </div>
  );
}
