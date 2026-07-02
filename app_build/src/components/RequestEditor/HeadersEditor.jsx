import React, { useState, useEffect } from 'react';
import useRequestStore from '../../store/requestStore';
import { Trash2 } from 'lucide-react';

export default function HeadersEditor() {
  const { getActiveRequest, updateRequest, activeTabId } = useRequestStore();
  const activeRequest = getActiveRequest();

  if (!activeRequest) return null;

  const headersObj = activeRequest.request?.headers || [];

  const getKVList = (obj) => {
    if (Array.isArray(obj)) {
      const list = obj.map(item => ({
        key: item.name || '',
        value: item.value || '',
        disabled: !!item.disabled,
      }));
      return [...list, { key: '', value: '', disabled: false }];
    }
    const list = Object.entries(obj).map(([k, v]) => ({
      key: k,
      value: v,
      disabled: false,
    }));
    return [...list, { key: '', value: '', disabled: false }];
  };

  const [list, setList] = useState(() => getKVList(headersObj));

  useEffect(() => {
    setList(getKVList(headersObj));
  }, [activeTabId]);

  const saveHeaders = (updatedList) => {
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
        headers: arr,
      },
    });
  };

  const handleChange = (idx, field, value) => {
    const updated = [...list];
    updated[idx][field] = value;

    if (idx === list.length - 1 && (updated[idx].key || updated[idx].value)) {
      updated.push({ key: '', value: '', disabled: false });
    }

    setList(updated);
    saveHeaders(updated);
  };

  const handleRemove = (idx) => {
    const updated = list.filter((_, i) => i !== idx);
    if (updated.length === 0 || updated[updated.length - 1].key !== '' || updated[updated.length - 1].value !== '') {
      updated.push({ key: '', value: '', disabled: false });
    }
    setList(updated);
    saveHeaders(updated);
  };

  return (
    <div className="flex flex-col h-full p-md">
      <div className="flex-grow overflow-auto flex flex-col gap-xs pr-xs">
        <div className="flex items-center gap-sm text-xs font-semibold pb-xs" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-tertiary)' }}>
          <div style={{ width: '20px' }}></div>
          <div style={{ flex: 1 }}>Header Name</div>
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
                // Invert logic: checkbox indicates enabled state
                updated[idx].disabled = !e.target.checked;
                setList(updated);
                saveHeaders(updated);
              }}
            />
            <input
              placeholder="e.g. Content-Type"
              value={item.key}
              onChange={(e) => handleChange(idx, 'key', e.target.value)}
              className="mono"
              style={{ flex: 1, fontSize: '0.8rem', padding: '5px 8px' }}
            />
            <input
              placeholder="Value"
              value={item.value}
              onChange={(e) => handleChange(idx, 'value', e.target.value)}
              className="mono"
              style={{ flex: 1, fontSize: '0.8rem', padding: '5px 8px' }}
            />
            <div style={{ width: '32px', display: 'flex', justifyContent: 'center' }}>
              {idx < list.length - 1 && (
                <button
                  className="btn-icon hover:text-danger"
                  style={{ padding: '6px' }}
                  onClick={() => handleRemove(idx)}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
