import React, { useState, useEffect } from 'react';
import useRequestStore from '../../store/requestStore';
import { Plus, Trash2 } from 'lucide-react';

export default function ParamsEditor() {
  const { getActiveRequest, updateRequest } = useRequestStore();
  const activeRequest = getActiveRequest();

  const [activeTab, setActiveTab] = useState('query'); // 'query' | 'path'

  if (!activeRequest) return null;

  const { params = { query: {}, path: {} } } = activeRequest.request || {};
  const queryParamsObj = params.query || {};
  const pathParamsObj = params.path || {};

  // Convert object to key-value list
  const getKVList = (obj) => {
    const list = Object.entries(obj).map(([k, v]) => ({ key: k, value: v }));
    return [...list, { key: '', value: '' }]; // always end with a blank row
  };

  const [queryList, setQueryList] = useState(() => getKVList(queryParamsObj));
  const [pathList, setPathList] = useState(() => getKVList(pathParamsObj));

  useEffect(() => {
    setQueryList(getKVList(queryParamsObj));
  }, [queryParamsObj]);

  useEffect(() => {
    setPathList(getKVList(pathParamsObj));
  }, [pathParamsObj]);

  const saveParams = (list, type) => {
    const obj = {};
    for (const item of list) {
      if (item.key.trim()) {
        obj[item.key.trim()] = item.value;
      }
    }
    updateRequest({
      request: {
        params: {
          ...params,
          [type]: obj
        }
      }
    });
  };

  const handleChange = (list, setList, index, field, value, type) => {
    const updated = [...list];
    updated[index][field] = value;

    // If typing in the last blank row, add a new blank row
    if (index === list.length - 1 && (updated[index].key || updated[index].value)) {
      updated.push({ key: '', value: '' });
    }

    setList(updated);
    saveParams(updated, type);
  };

  const handleRemove = (list, setList, index, type) => {
    const updated = list.filter((_, i) => i !== index);
    if (updated.length === 0 || updated[updated.length - 1].key !== '' || updated[updated.length - 1].value !== '') {
      updated.push({ key: '', value: '' });
    }
    setList(updated);
    saveParams(updated, type);
  };

  const currentList = activeTab === 'query' ? queryList : pathList;
  const currentSetList = activeTab === 'query' ? setQueryList : setPathList;

  return (
    <div className="flex flex-col h-full p-md">
      {/* Selector */}
      <div className="flex gap-sm mb-md" style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
        <button
          className={`tab-item ${activeTab === 'query' ? 'active' : ''}`}
          onClick={() => setActiveTab('query')}
          style={{ padding: '4px 12px', fontSize: '0.8rem' }}
        >
          Query Parameters
        </button>
        <button
          className={`tab-item ${activeTab === 'path' ? 'active' : ''}`}
          onClick={() => setActiveTab('path')}
          style={{ padding: '4px 12px', fontSize: '0.8rem' }}
        >
          Path Parameters
        </button>
      </div>

      {/* Editor list */}
      <div className="flex-1 overflow-auto flex flex-col gap-xs pr-xs">
        <div className="flex items-center gap-sm text-xs font-semibold pb-xs" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-tertiary)' }}>
          <div style={{ flex: 1 }}>Parameter Key</div>
          <div style={{ flex: 1 }}>Value</div>
          <div style={{ width: '32px' }} />
        </div>

        {currentList.map((item, idx) => (
          <div key={idx} className="flex items-center gap-sm">
            <input
              placeholder="Key"
              value={item.key}
              onChange={(e) => handleChange(currentList, currentSetList, idx, 'key', e.target.value, activeTab)}
              className="mono"
              style={{ flex: 1, fontSize: '0.8rem', padding: '5px 8px' }}
            />
            <input
              placeholder="Value"
              value={item.value}
              onChange={(e) => handleChange(currentList, currentSetList, idx, 'value', e.target.value, activeTab)}
              className="mono"
              style={{ flex: 1, fontSize: '0.8rem', padding: '5px 8px' }}
            />
            <div style={{ width: '32px', display: 'flex', justifyContent: 'center' }}>
              {idx < currentList.length - 1 && (
                <button
                  className="btn-icon hover:text-danger"
                  style={{ padding: '6px' }}
                  onClick={() => handleRemove(currentList, currentSetList, idx, activeTab)}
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
