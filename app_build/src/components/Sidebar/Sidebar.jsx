import React, { useState, useEffect } from 'react';
import WorkspaceSelector from './WorkspaceSelector';
import ProjectTree from './ProjectTree';
import EnvironmentSelector from '../Environment/EnvironmentSelector';
import ProjectSettingsModal from './ProjectSettingsModal';
import ImportRequestModal from './ImportRequestModal';
import useWorkspaceStore from '../../store/workspaceStore';
import useRequestStore from '../../store/requestStore';
import { Plus, FolderPlus, FilePlus, Settings } from 'lucide-react';
import './Sidebar.css';

/**
 * Sidebar — Main navigation panel with workspace/project selection and request tree
 */
export default function Sidebar({ style }) {
  const { activeWorkspace, activeProject } = useWorkspaceStore();
  const { newRequest } = useRequestStore();
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Listen for Command Palette custom events
  useEffect(() => {
    const openCurl = () => setShowImportModal(true);
    window.addEventListener('monkeyapi:open-curl-import', openCurl);
    return () => window.removeEventListener('monkeyapi:open-curl-import', openCurl);
  }, []);

  return (
    <aside className="sidebar" style={style}>
      {/* ── Workspace Selector ── */}
      <WorkspaceSelector />

      {/* ── Project Actions Bar ── */}
      {activeProject && (
        <div className="sidebar-actions">
          <EnvironmentSelector />
          <div className="sidebar-actions-buttons">
            <button
              className="btn-icon tooltip"
              data-tooltip="Project Settings"
              onClick={() => setShowSettingsModal(true)}
            >
              <Settings size={16} />
            </button>
            <button
              className="btn-icon tooltip"
              data-tooltip="Import Request"
              onClick={() => setShowImportModal(true)}
            >
              <FolderPlus size={16} />
            </button>
            <button
              className="btn-icon tooltip"
              data-tooltip="New Request"
              onClick={() => newRequest()}
            >
              <FilePlus size={16} />
            </button>
            <NewItemMenu parentPath={activeProject.path} onImport={() => setShowImportModal(true)} />
          </div>
        </div>
      )}

      {/* ── Request Tree ── */}
      <div className="sidebar-tree">
        {activeProject ? (
          <ProjectTree />
        ) : activeWorkspace ? (
          <ProjectList />
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <p className="empty-state-title">No workspace</p>
            <p className="empty-state-text">
              Create or open a workspace to start organizing your API requests
            </p>
          </div>
        )}
      </div>

      {showSettingsModal && (
        <ProjectSettingsModal onClose={() => setShowSettingsModal(false)} />
      )}
      {showImportModal && (
        <ImportRequestModal onClose={() => setShowImportModal(false)} />
      )}
    </aside>
  );
}

/**
 * ProjectList — Shows projects within the active workspace
 */
function ProjectList() {
  const { activeWorkspace, selectProject, createProject } = useWorkspaceStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const projects = activeWorkspace?.projects || [];

  const handleCreate = async () => {
    if (newName.trim()) {
      await createProject(newName.trim());
      setNewName('');
      setIsCreating(false);
    }
  };

  return (
    <div className="project-list">
      <div className="project-list-header">
        <span className="text-sm font-semibold" style={{ color: 'var(--text-tertiary)' }}>
          PROJECTS
        </span>
        <button className="btn-icon" onClick={() => setIsCreating(true)}>
          <Plus size={14} />
        </button>
      </div>

      {isCreating && (
        <div className="project-create-form animate-fadeIn">
          <input
            autoFocus
            placeholder="Project name..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
              if (e.key === 'Escape') setIsCreating(false);
            }}
            onBlur={() => {
              if (!newName.trim()) setIsCreating(false);
            }}
          />
        </div>
      )}

      {projects.map((project) => (
        <button
          key={project.path}
          className="project-item"
          onClick={() => selectProject(project)}
        >
          <span className="project-item-icon">📦</span>
          <span className="project-item-name truncate">{project.name}</span>
        </button>
      ))}

      {projects.length === 0 && !isCreating && (
        <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
          <p className="empty-state-text">
            No projects yet. Click + to create one.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * NewItemMenu — Dropdown for creating new folders/requests
 */
function NewItemMenu({ parentPath, onImport }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // 'folder' | 'request'
  const [name, setName] = useState('');
  const { createFolder, createRequest } = useWorkspaceStore();

  const handleCreate = async () => {
    if (!name.trim()) return;
    if (mode === 'folder') {
      await createFolder(parentPath, name.trim());
    } else {
      await createRequest(parentPath, name.trim(), 'GET');
    }
    setName('');
    setMode(null);
    setOpen(false);
  };

  if (mode) {
    return (
      <div className="relative">
        <button
          className="btn-icon tooltip"
          data-tooltip={mode === 'folder' ? 'New Folder' : 'New Request'}
          onClick={() => setMode(null)}
        >
          {mode === 'folder' ? <FolderPlus size={16} /> : <FilePlus size={16} />}
        </button>
        <div className="sidebar-create-popover animate-fadeIn">
          <input
            autoFocus
            placeholder={mode === 'folder' ? 'Folder name...' : 'Request name...'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
              if (e.key === 'Escape') { setName(''); setMode(null); setOpen(false); }
            }}
          />
          <div className="sidebar-create-actions">
            <button
              className="btn btn-ghost"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setName(''); setMode(null); setOpen(false); }}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleCreate}
              disabled={!name.trim()}
            >
              Create
            </button>
          </div>
        </div>
        <div
          className="context-menu-backdrop"
          onClick={() => { setName(''); setMode(null); setOpen(false); }}
        />
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        className="btn-icon tooltip"
        data-tooltip="New..."
        onClick={() => setOpen(!open)}
      >
        <Plus size={16} />
      </button>
      {open && (
        <>
          <div className="context-menu" style={{ top: '100%', right: 0, position: 'absolute' }}>
            <button
              className="context-menu-item"
              onClick={() => { setMode('folder'); setOpen(false); }}
            >
              <FolderPlus size={14} />
              New Folder
            </button>
            <button
              className="context-menu-item"
              onClick={() => { setMode('request'); setOpen(false); }}
            >
              <FilePlus size={14} />
              New Request
            </button>
            <div className="context-menu-separator" />
            <button
              className="context-menu-item"
              onClick={() => { onImport && onImport(); setOpen(false); }}
            >
              <FilePlus size={14} />
              Import...
            </button>
          </div>
          <div
            className="context-menu-backdrop"
            onClick={() => setOpen(false)}
          />
        </>
      )}
    </div>
  );
}
