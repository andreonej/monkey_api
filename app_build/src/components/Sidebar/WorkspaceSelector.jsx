import React, { useState } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import { ChevronDown, FolderOpen, Plus, ArrowLeft } from 'lucide-react';

/**
 * WorkspaceSelector — Dropdown to switch between workspaces,
 * with back button when inside a project
 */
export default function WorkspaceSelector() {
  const {
    workspaces,
    activeWorkspace,
    activeProject,
    selectWorkspace,
    addWorkspace,
    createWorkspace,
  } = useWorkspaceStore();

  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const handleSelect = (ws) => {
    selectWorkspace(ws);
    setIsOpen(false);
  };

  const handleAdd = async () => {
    await addWorkspace();
    setIsOpen(false);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    // Use the default workspace directory
    const dirPath = await window.monkeyApi.workspace.selectDirectory();
    if (dirPath) {
      await createWorkspace(dirPath, newName.trim());
      setNewName('');
      setIsCreating(false);
      setIsOpen(false);
    }
  };

  // If inside a project, show back button
  if (activeProject) {
    return (
      <div className="workspace-selector">
        <button
          className="workspace-back-btn"
          onClick={() => useWorkspaceStore.getState().selectWorkspace(activeWorkspace)}
        >
          <ArrowLeft size={14} />
          <span>Back to projects</span>
        </button>
        <div className="workspace-select-btn" style={{ cursor: 'default' }}>
          <span className="workspace-select-icon">📦</span>
          <span className="workspace-select-name">{activeProject.name}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-selector relative">
      <button
        className="workspace-select-btn"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="workspace-select-icon">
          {activeWorkspace ? '🗂️' : '📁'}
        </span>
        <span className="workspace-select-name">
          {activeWorkspace?.name || 'Select Workspace'}
        </span>
        <ChevronDown
          size={14}
          className={`workspace-select-chevron ${isOpen ? 'open' : ''}`}
        />
      </button>

      {isOpen && (
        <>
          <div className="workspace-dropdown">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                className={`workspace-dropdown-item ${
                  activeWorkspace?.id === ws.id ? 'active' : ''
                }`}
                onClick={() => handleSelect(ws)}
              >
                <FolderOpen size={14} />
                <span className="truncate">{ws.name}</span>
              </button>
            ))}

            {workspaces.length > 0 && <div className="workspace-dropdown-divider" />}

            {isCreating ? (
              <div style={{ padding: 'var(--space-xs)' }}>
                <input
                  autoFocus
                  placeholder="Workspace name..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreate();
                    if (e.key === 'Escape') setIsCreating(false);
                  }}
                  style={{ width: '100%', fontSize: '0.82rem' }}
                />
              </div>
            ) : (
              <>
                <button
                  className="workspace-dropdown-item"
                  onClick={() => setIsCreating(true)}
                >
                  <Plus size={14} />
                  Create new workspace
                </button>
                <button className="workspace-dropdown-item" onClick={handleAdd}>
                  <FolderOpen size={14} />
                  Open existing folder
                </button>
              </>
            )}
          </div>
          <div className="context-menu-backdrop" onClick={() => { setIsOpen(false); setIsCreating(false); }} />
        </>
      )}
    </div>
  );
}
