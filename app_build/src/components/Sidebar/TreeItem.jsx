import React, { useState } from 'react';
import { ChevronRight, Folder, FolderOpen, Trash2, Edit3, FilePlus, FolderPlus, Copy, Download } from 'lucide-react';
import useWorkspaceStore from '../../store/workspaceStore';
import ImportRequestModal from './ImportRequestModal';
import { useToast } from '../UI/ToastProvider';

/**
 * TreeItem — Individual node in the project tree (folder or request)
 * Supports expand/collapse, context menu, and inline rename
 */
export default function TreeItem({ item, depth, onSelect, activeId }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [contextMenu, setContextMenu] = useState(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(item.name);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const { deleteItem, renameItem, createFolder, createRequest, refreshProject, showConfirm, closeConfirm, showPrompt, closePrompt } = useWorkspaceStore();
  const { showToast } = useToast();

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
    showConfirm({
      title: 'Delete Item',
      message: `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      isDanger: true,
      onConfirm: async () => {
        closeConfirm();
        await deleteItem(item.path);
      },
      onCancel: () => closeConfirm(),
    });
  };

  const handleRename = async () => {
    if (newName.trim() && newName !== item.name) {
      await renameItem(item.path, newName.trim());
    }
    setIsRenaming(false);
  };

  const handleNewFolder = async () => {
    setContextMenu(null);
    showPrompt({
      title: 'New Folder',
      message: 'Enter folder name:',
      placeholder: 'e.g. users',
      onConfirm: async (name) => {
        closePrompt();
        await createFolder(item.path, name);
      },
      onCancel: () => closePrompt(),
    });
  };

  const handleNewRequest = async () => {
    setContextMenu(null);
    showPrompt({
      title: 'New Request',
      message: 'Enter request name:',
      placeholder: 'e.g. get-user',
      onConfirm: async (name) => {
        closePrompt();
        await createRequest(item.path, name, 'GET');
      },
      onCancel: () => closePrompt(),
    });
  };

  const handleClone = async () => {
    setContextMenu(null);
    try {
      const res = await window.monkeyApi.import.cloneRequest({
        sourcePath: item.path,
        targetPath: item.path.substring(0, item.path.lastIndexOf('\\')) || item.path.substring(0, item.path.lastIndexOf('/')) // parent path
      });
      if (res.success) {
        await refreshProject(useWorkspaceStore.getState().activeProject.path);
        showToast('Request cloned successfully', 'success');
      } else {
        showToast('Failed to clone request: ' + res.error, 'error');
      }
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };

  const methodColor = item.method
    ? `var(--method-${item.method.toLowerCase()})`
    : undefined;

  return (
    <div className="animate-fadeIn">
      <button
        className={`tree-item ${isActive ? 'active' : ''} ${isDragOver ? 'drag-over' : ''}`}
        style={{ '--depth': depth }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.setData('text/plain', item.path);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isDragOver) {
            setIsDragOver(true);
          }
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (isDragOver) {
            setIsDragOver(false);
          }
        }}
        onDrop={async (e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragOver(false);
          const sourcePath = e.dataTransfer.getData('text/plain');
          if (sourcePath && sourcePath !== item.path) {
            try {
              const res = await window.monkeyApi.fs.moveItem(sourcePath, item.path);
              if (res.success) {
                await refreshProject();
                showToast('Item moved successfully', 'success');
              } else {
                showToast(res.error, 'error');
              }
            } catch (err) {
              showToast('Error moving item: ' + err.message, 'error');
            }
          }
        }}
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
                <button className="context-menu-item" onClick={() => { setShowImportModal(true); setContextMenu(null); }}>
                  <Download size={14} />
                  Import...
                </button>
                <div className="context-menu-separator" />
              </>
            )}
            {!isFolder && (
              <button className="context-menu-item" onClick={handleClone}>
                <Copy size={14} />
                Clone
              </button>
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

      {showImportModal && (
        <React.Suspense fallback={null}>
          <ImportRequestModal 
            defaultTargetPath={item.path} 
            onClose={() => setShowImportModal(false)} 
          />
        </React.Suspense>
      )}
    </div>
  );
}
