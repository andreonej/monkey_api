import React, { useState } from 'react';
import { ChevronRight, Folder, FolderOpen, Trash2, Edit3, FilePlus, FolderPlus } from 'lucide-react';
import useWorkspaceStore from '../../store/workspaceStore';

/**
 * TreeItem — Individual node in the project tree (folder or request)
 * Supports expand/collapse, context menu, and inline rename
 */
export default function TreeItem({ item, depth, onSelect, activeId }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [contextMenu, setContextMenu] = useState(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(item.name);
  const { deleteItem, renameItem, createFolder, createRequest } = useWorkspaceStore();

  const isFolder = item.type === 'folder';
  const isActive = item.path === activeId;

  const handleClick = () => {
    if (isFolder) {
      setIsExpanded(!isExpanded);
    } else {
      onSelect(item);
    }
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleDelete = async () => {
    setContextMenu(null);
    if (confirm(`Delete "${item.name}"?`)) {
      await deleteItem(item.path);
    }
  };

  const handleRename = async () => {
    if (newName.trim() && newName !== item.name) {
      await renameItem(item.path, newName.trim());
    }
    setIsRenaming(false);
  };

  const handleNewFolder = async () => {
    setContextMenu(null);
    const name = prompt('Folder name:');
    if (name) await createFolder(item.path, name);
  };

  const handleNewRequest = async () => {
    setContextMenu(null);
    const name = prompt('Request name:');
    if (name) await createRequest(item.path, name, 'GET');
  };

  const methodColor = item.method
    ? `var(--method-${item.method.toLowerCase()})`
    : undefined;

  return (
    <div className="animate-fadeIn">
      <button
        className={`tree-item ${isActive ? 'active' : ''}`}
        style={{ '--depth': depth }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        {/* Chevron (only for folders) */}
        {isFolder ? (
          <span className={`tree-item-chevron ${isExpanded ? 'open' : ''}`}>
            <ChevronRight size={12} />
          </span>
        ) : (
          <span style={{ width: 16 }} />
        )}

        {/* Icon */}
        <span className="tree-item-icon">
          {isFolder ? (
            isExpanded ? <FolderOpen size={14} style={{ color: 'var(--accent-secondary)' }} /> : <Folder size={14} style={{ color: 'var(--text-tertiary)' }} />
          ) : (
            <span className={`method-badge ${item.method?.toLowerCase()}`}>
              {item.method?.substring(0, 3)}
            </span>
          )}
        </span>

        {/* Name */}
        {isRenaming ? (
          <input
            autoFocus
            className="tree-item-rename"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename();
              if (e.key === 'Escape') setIsRenaming(false);
            }}
            onBlur={handleRename}
            style={{
              flex: 1,
              background: 'var(--bg-input)',
              border: '1px solid var(--accent-primary)',
              borderRadius: 'var(--radius-sm)',
              padding: '2px 6px',
              fontSize: '0.82rem',
              color: 'var(--text-primary)',
            }}
          />
        ) : (
          <span className="tree-item-name">{item.name}</span>
        )}

        {/* Actions (visible on hover) */}
        <span className="tree-item-actions">
          <span
            className="btn-icon"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete();
            }}
            style={{ padding: 2 }}
          >
            <Trash2 size={12} />
          </span>
        </span>
      </button>

      {/* Children (for folders) */}
      {isFolder && isExpanded && item.children && (
        <div className="tree-children">
          {item.children.map((child) => (
            <TreeItem
              key={child.id}
              item={child}
              depth={depth + 1}
              onSelect={onSelect}
              activeId={activeId}
            />
          ))}
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div
            className="context-menu"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            {isFolder && (
              <>
                <button className="context-menu-item" onClick={handleNewRequest}>
                  <FilePlus size={14} />
                  New Request
                </button>
                <button className="context-menu-item" onClick={handleNewFolder}>
                  <FolderPlus size={14} />
                  New Folder
                </button>
                <div className="context-menu-separator" />
              </>
            )}
            <button
              className="context-menu-item"
              onClick={() => {
                setIsRenaming(true);
                setContextMenu(null);
              }}
            >
              <Edit3 size={14} />
              Rename
            </button>
            <button className="context-menu-item danger" onClick={handleDelete}>
              <Trash2 size={14} />
              Delete
            </button>
          </div>
          <div
            className="context-menu-backdrop"
            onClick={() => setContextMenu(null)}
          />
        </>
      )}
    </div>
  );
}
