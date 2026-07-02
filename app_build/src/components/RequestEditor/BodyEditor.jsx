import React from 'react';
import useRequestStore from '../../store/requestStore';

export default function BodyEditor() {
  const { getActiveRequest, updateRequest } = useRequestStore();
  const activeRequest = getActiveRequest();

  if (!activeRequest) return null;

  const body = activeRequest.request?.body || { type: 'none', content: '' };
  const bodyType = body.type || 'none';
  const content = body.content || '';

  const handleTypeChange = (e) => {
    const type = e.target.value;
    updateRequest({
      request: {
        body: {
          ...body,
          type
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
        alert('Invalid JSON: ' + err.message);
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
        alert('Failed to format XML: ' + err.message);
      }
    }
  };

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
          <option value="form-data">Form Data (multipart/form-data)</option>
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
      <div className="flex-1 min-h-[250px] flex">
        {bodyType === 'none' ? (
          <div className="flex-1 flex items-center justify-center text-xs" style={{ color: 'var(--text-tertiary)' }}>
            This request does not send a body.
          </div>
        ) : (
          <textarea
            value={content}
            onChange={handleContentChange}
            placeholder={
              bodyType === 'json'
                ? '{\n  "key": "value"\n}'
                : bodyType === 'form-data'
                ? 'key=value\nanother_key=another_value'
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
