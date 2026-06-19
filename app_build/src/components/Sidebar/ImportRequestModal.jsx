import React, { useState } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import { X, AlertTriangle } from 'lucide-react';
import './ImportRequestModal.css';

export default function ImportRequestModal({ onClose, defaultTargetPath }) {
  const { activeProject, refreshProject } = useWorkspaceStore();
  const [activeTab, setActiveTab] = useState('curl');
  const [curlInput, setCurlInput] = useState('');
  const [fileInput, setFileInput] = useState(null); // { path: string, name: string }
  const [targetPath, setTargetPath] = useState(defaultTargetPath || activeProject?.path);
  const [name, setName] = useState('');
  
  const [preview, setPreview] = useState(null);
  const [editedNames, setEditedNames] = useState({}); // { index: 'New Name' }
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handlePreview = async () => {
    setError('');
    setPreview(null);
    setEditedNames({});
    setIsLoading(true);

    try {
      if (activeTab === 'curl') {
        if (!curlInput.trim()) {
          throw new Error('Please enter a cURL command');
        }
        
        const res = await window.monkeyApi.import.preview({
          type: 'curl',
          input: curlInput,
          targetPath,
          name: name || undefined
        });

        if (!res.success) throw new Error(res.error);
        setPreview(res.data);
      } else if (activeTab === 'file') {
        if (!fileInput) {
          throw new Error('Please select a file to import');
        }

        const res = await window.monkeyApi.import.preview({
          type: 'file', // We will route this in importService
          input: { filePath: fileInput.path },
          targetPath
        });

        if (!res.success) throw new Error(res.error);
        setPreview(res.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCommit = async () => {
    setError('');
    setIsLoading(true);

    try {
      // Create a modified payload with user-edited names
      const finalItems = preview.items.map((item, i) => {
        if (editedNames[i] && editedNames[i].trim() !== '') {
          // It's tricky to override here because we just send the input to the backend again.
          // Wait, if it's 'curl', the backend takes 'name' parameter. 
          // If it's file, it'll need an array of edits.
        }
        return item;
      });

      const res = await window.monkeyApi.import.commit({
        type: activeTab,
        input: activeTab === 'curl' ? curlInput : { filePath: fileInput.path },
        targetPath,
        name: editedNames[0] || name || undefined, // Simple handling for curl for now
        edits: editedNames // For future multiple-file imports
      });

      if (!res.success) throw new Error(res.error);
      
      await refreshProject(activeProject.path);
      onClose();
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  if (!activeProject) return null;

  return (
    <div className="modal-overlay" style={{ zIndex: 1001 }}>
      <div className="modal-content" style={{ width: '50vw', minWidth: '600px', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', height: 'auto', padding: '20px', borderRadius: '12px', background: 'var(--bg-primary, #fff)', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
        <div className="modal-header">
          <h2 className="modal-title">Import Request</h2>
          <button className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-tabs">
          <button 
            className={`modal-tab ${activeTab === 'curl' ? 'active' : ''}`}
            onClick={() => { setActiveTab('curl'); setPreview(null); setError(''); }}
          >
            cURL
          </button>
          <button 
            className={`modal-tab ${activeTab === 'file' ? 'active' : ''}`}
            onClick={() => { setActiveTab('file'); setPreview(null); setError(''); }}
          >
            File
          </button>
        </div>

        <div className="modal-content" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {error && (
            <div className="alert-error" style={{ marginBottom: 15, padding: 10, background: 'var(--bg-error, #ffebee)', color: 'var(--text-error, #c62828)', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          {activeTab === 'curl' && !preview && (
            <div className="form-group" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <label className="form-label">Paste cURL Command</label>
              <textarea
                className="form-input"
                style={{ flex: 1, minHeight: '150px', fontFamily: 'monospace', resize: 'none' }}
                placeholder="curl https://api.example.com -X POST ..."
                value={curlInput}
                onChange={(e) => setCurlInput(e.target.value)}
              />
            </div>
          )}

          {activeTab === 'file' && !preview && (
            <div className="form-group" style={{ marginTop: 10 }}>
              <label className="form-label">Select File (Postman / Insomnia / Bruno)</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  readOnly
                  placeholder="No file or folder selected..."
                  value={fileInput ? fileInput.path : ''}
                />
                <button
                  className="btn btn-ghost"
                  onClick={async () => {
                    const filePath = await window.monkeyApi.import.selectFile({
                      filters: [{ name: 'Supported Formats', extensions: ['json', 'yaml', 'yml', 'bru'] }]
                    });
                    if (filePath) {
                      setFileInput({ path: filePath, name: filePath.split('\\').pop().split('/').pop() });
                      setError('');
                    }
                  }}
                >
                  Select File
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={async () => {
                    const dirPath = await window.monkeyApi.import.selectDirectory({});
                    if (dirPath) {
                      setFileInput({ path: dirPath, name: dirPath.split('\\').pop().split('/').pop() });
                      setError('');
                    }
                  }}
                >
                  Select Folder
                </button>
              </div>
            </div>
          )}

          {/* Target Folder and Name (Only if no preview yet) */}
          {!preview && (
            <div style={{ display: 'grid', gridTemplateColumns: activeTab === 'curl' ? '1fr 1fr' : '1fr', gap: 15, marginTop: 15 }}>
              <div className="form-group">
                <label className="form-label">Target Folder</label>
                <input
                  className="form-input"
                  value={targetPath}
                  onChange={(e) => setTargetPath(e.target.value)}
                  readOnly
                  title="Target path"
                />
              </div>
              {activeTab === 'curl' && (
                <div className="form-group">
                  <label className="form-label">Request Name (Optional)</label>
                  <input
                    className="form-input"
                    placeholder="Auto-detected if empty"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          {/* Preview View */}
          {preview && (
            <div className="preview-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <h3 style={{ fontSize: '0.9rem', marginBottom: 10, color: 'var(--text-secondary)' }}>Preview</h3>
              <div className="preview-items" style={{ flex: 1, background: 'var(--bg-secondary)', padding: 10, borderRadius: 4, overflowY: 'auto' }}>
                {preview.items.map((item, i) => (
                  <div key={i} className="preview-item" style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 10, paddingBottom: 10, borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`method-badge ${item.request.request.method.toLowerCase()}`} style={{ fontSize: '0.75rem' }}>
                        {item.request.request.method}
                      </span>
                      <input 
                        className="form-input" 
                        style={{ padding: '2px 6px', fontSize: '0.85rem', height: '24px', flex: 1 }}
                        value={editedNames[i] !== undefined ? editedNames[i] : item.request.meta.name}
                        onChange={(e) => setEditedNames(prev => ({ ...prev, [i]: e.target.value }))}
                        title="Edit name before saving"
                      />
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', wordBreak: 'break-all' }}>{item.targetPath}</span>
                    
                    {item.warnings && item.warnings.length > 0 && (
                      <div style={{ marginTop: 5, color: '#f59e0b', fontSize: '0.8rem' }}>
                        <strong>Warnings:</strong>
                        <ul style={{ paddingLeft: 20, margin: 0 }}>
                          {item.warnings.map((w, j) => <li key={j}>{w}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-actions mt-lg">
          <button className="btn btn-ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </button>
          
          {!preview ? (
            <button 
              className="btn btn-primary" 
              onClick={handlePreview} 
              disabled={isLoading || (activeTab === 'curl' && !curlInput.trim()) || (activeTab === 'file' && !fileInput)}
            >
              {isLoading ? 'Processing...' : 'Preview Import'}
            </button>
          ) : (
            <button 
              className="btn btn-primary" 
              onClick={handleCommit}
              disabled={isLoading}
            >
              {isLoading ? 'Importing...' : 'Confirm Import'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
