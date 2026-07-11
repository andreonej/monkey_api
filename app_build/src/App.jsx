import React, { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar/Sidebar';
import RequestEditor from './components/RequestEditor/RequestEditor';
import ResponseViewer from './components/ResponseViewer/ResponseViewer';
import useWorkspaceStore from './store/workspaceStore';
import useRequestStore from './store/requestStore';
import useResponseStore from './store/responseStore';
import useEnvironmentStore from './store/environmentStore';
import { Send, Zap, Search, Terminal, Sun, Moon, Command } from 'lucide-react';
import ToastProvider, { useToast } from './components/UI/ToastProvider';
import ConfirmDialog from './components/UI/ConfirmDialog';
import PromptDialog from './components/UI/PromptDialog';
import CommandPalette from './components/UI/CommandPalette';
import QuickSearch from './components/UI/QuickSearch';
import './App.css';

/**
 * MainAppContent — App logic wrapped inside ToastProvider
 */
function MainAppContent() {
  const { loadWorkspaces, confirmDialog, promptDialog, closeConfirm, closePrompt, showPrompt } = useWorkspaceStore();
  const { activeTabId, saveRequest, openRequest } = useRequestStore();
  const { showToast } = useToast();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  // Theme: persist in localStorage, apply to <html data-theme>
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('monkeyapi-theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('monkeyapi-theme', theme);
    // Sync Electron native titlebar overlay colors with the active theme
    if (window.monkeyApi?.window?.setTheme) {
      window.monkeyApi.window.setTheme(theme);
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const [editorWidthPercent, setEditorWidthPercent] = useState(50);
  const [isResizing, setIsResizing] = useState(false);

  // Sidebar resizer
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [isSidebarResizing, setIsSidebarResizing] = useState(false);

  const startSidebarResizing = (e) => {
    e.preventDefault();
    setIsSidebarResizing(true);
  };

  const startResizing = (e) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e) => {
      const container = document.querySelector('.app-main');
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const newWidthPercent = ((e.clientX - containerRect.left) / containerRect.width) * 100;
      setEditorWidthPercent(Math.max(20, Math.min(80, newWidthPercent)));
    };

    const handleMouseUp = () => setIsResizing(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Sidebar resize effect
  useEffect(() => {
    if (!isSidebarResizing) return;

    const handleMouseMove = (e) => {
      const container = document.querySelector('.app-content');
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const newWidth = e.clientX - containerRect.left;
      setSidebarWidth(Math.max(180, Math.min(480, newWidth)));
    };

    const handleMouseUp = () => setIsSidebarResizing(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isSidebarResizing]);

  useEffect(() => {
    loadWorkspaces();
  }, []);

  // Global Keyboard Shortcuts handler
  useEffect(() => {
    const handleGlobalShortcuts = async (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const key = e.key.toLowerCase();

      if (key === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      } else if (key === 'p') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (key === 's') {
        e.preventDefault();
        const activeReq = useRequestStore.getState().getActiveRequest();
        if (activeReq) {
          await saveRequest();
          showToast('Request saved successfully', 'success');
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const activeReq = useRequestStore.getState().getActiveRequest();
        if (activeReq) {
          const variables = useEnvironmentStore.getState().getMergedVariables();
          showToast('Sending request...', 'info');
          const result = await useResponseStore.getState().sendRequest(activeReq, variables);
          if (result && result.success) {
            if (result.variables) {
              useEnvironmentStore.getState().setRuntimeVariables(result.variables);
            }
            showToast('Response received', 'success');
          } else {
            showToast('Request failed', 'error');
          }
        }
      } else if (key === 'w') {
        e.preventDefault();
        const activeId = useRequestStore.getState().activeTabId;
        if (activeId) {
          useRequestStore.getState().closeTab(activeId);
        }
      } else if (key === 'd') {
        e.preventDefault();
        const activeReq = useRequestStore.getState().getActiveRequest();
        if (activeReq && activeReq.meta?.path) {
          try {
            const sourcePath = activeReq.meta.path;
            const parentPath = sourcePath.substring(0, sourcePath.lastIndexOf('\\')) || sourcePath.substring(0, sourcePath.lastIndexOf('/'));
            const res = await window.monkeyApi.import.cloneRequest({ sourcePath, targetPath: parentPath });
            if (res.success) {
              showToast('Request cloned successfully', 'success');
              await useWorkspaceStore.getState().refreshProject();
            } else {
              showToast('Clone failed: ' + res.error, 'error');
            }
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [saveToast => showToast]);

  const commandActions = [
    {
      name: 'Search Requests',
      shortcut: 'Ctrl+P',
      icon: '🔍',
      action: () => setIsSearchOpen(true),
    },
    {
      name: 'New Request',
      icon: '➕',
      action: () => {
        showPrompt({
          title: 'New Request',
          message: 'Enter name for the new request:',
          placeholder: 'Get Users',
          onConfirm: async (name) => {
            closePrompt();
            const activeProject = useWorkspaceStore.getState().activeProject;
            if (activeProject) {
              const res = await useWorkspaceStore.getState().createRequest(activeProject.path, name);
              if (res.success) {
                showToast(`Request "${name}" created`, 'success');
                if (res.data && res.data.path) {
                  openRequest({ path: res.data.path, name });
                }
              } else {
                showToast(res.error, 'error');
              }
            } else {
              showToast('No active project selected', 'error');
            }
          },
          onCancel: () => closePrompt()
        });
      },
    },
    {
      name: 'New Folder',
      icon: '📁',
      action: () => {
        showPrompt({
          title: 'New Folder',
          message: 'Enter folder name:',
          placeholder: 'auth-endpoints',
          onConfirm: async (name) => {
            closePrompt();
            const activeProject = useWorkspaceStore.getState().activeProject;
            if (activeProject) {
              const res = await useWorkspaceStore.getState().createFolder(activeProject.path, name);
              if (res.success) {
                showToast(`Folder "${name}" created`, 'success');
              } else {
                showToast(res.error, 'error');
              }
            } else {
              showToast('No active project selected', 'error');
            }
          },
          onCancel: () => closePrompt()
        });
      },
    },
    {
      name: 'Save Active Request',
      shortcut: 'Ctrl+S',
      icon: '💾',
      action: async () => {
        const activeReq = useRequestStore.getState().getActiveRequest();
        if (activeReq) {
          await saveRequest();
          showToast('Request saved successfully', 'success');
        } else {
          showToast('No active request to save', 'error');
        }
      },
    },
    {
      name: 'Send Active Request',
      shortcut: 'Ctrl+Enter',
      icon: '🚀',
      action: async () => {
        const activeReq = useRequestStore.getState().getActiveRequest();
        if (activeReq) {
          const variables = useEnvironmentStore.getState().getMergedVariables();
          showToast('Sending request...', 'info');
          const result = await useResponseStore.getState().sendRequest(activeReq, variables);
          if (result && result.success) {
            if (result.variables) {
              useEnvironmentStore.getState().setRuntimeVariables(result.variables);
            }
            showToast('Response received', 'success');
          } else {
            showToast('Request failed', 'error');
          }
        } else {
          showToast('No active request to send', 'error');
        }
      },
    },
    {
      name: 'Clone Active Request',
      shortcut: 'Ctrl+D',
      icon: '👯',
      action: async () => {
        const activeReq = useRequestStore.getState().getActiveRequest();
        if (activeReq && activeReq.meta?.path) {
          try {
            const sourcePath = activeReq.meta.path;
            const parentPath = sourcePath.substring(0, sourcePath.lastIndexOf('\\')) || sourcePath.substring(0, sourcePath.lastIndexOf('/'));
            const res = await window.monkeyApi.import.cloneRequest({ sourcePath, targetPath: parentPath });
            if (res.success) {
              showToast('Request cloned successfully', 'success');
              await useWorkspaceStore.getState().refreshProject();
            } else {
              showToast('Clone failed: ' + res.error, 'error');
            }
          } catch (err) {
            showToast(err.message, 'error');
          }
        } else {
          showToast('No active request to clone', 'error');
        }
      },
    },
    {
      name: 'Import from cURL',
      icon: '📥',
      action: () => {
        // Trigger the cURL import modal in the sidebar via a custom event
        window.dispatchEvent(new CustomEvent('monkeyapi:open-curl-import'));
      },
    },
    {
      name: 'Manage Environments',
      icon: '🌍',
      action: () => {
        window.dispatchEvent(new CustomEvent('monkeyapi:open-environments'));
      },
    },
    {
      name: 'Toggle Theme (Dark / Light)',
      icon: theme === 'dark' ? '☀️' : '🌙',
      action: () => toggleTheme(),
    },
  ];

  return (
    <div className="app-layout">
      {/* ── Titlebar ── */}
      <div className="app-titlebar">
        <div className="titlebar-logo">
          <span className="titlebar-logo-icon">🐒</span>
          <span className="titlebar-logo-text">MonkeyAPI</span>
        </div>
        {/* ── Titlebar Actions (before drag region so they're visible) ── */}
        <div className="titlebar-actions">
          <button
            id="btn-quick-search"
            className="titlebar-btn tooltip"
            data-tooltip="Quick Search (Ctrl+P)"
            onClick={() => setIsSearchOpen(true)}
            title="Quick Search"
          >
            <Search size={15} />
          </button>
          <button
            id="btn-command-palette"
            className="titlebar-btn tooltip"
            data-tooltip="Commands (Ctrl+K)"
            onClick={() => setIsPaletteOpen(true)}
            title="Command Palette"
          >
            <Command size={15} />
          </button>
          <div className="titlebar-separator" />
          <button
            id="btn-theme-toggle"
            className="titlebar-btn tooltip"
            data-tooltip={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            onClick={toggleTheme}
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
        {/* Drag region fills remaining space (leaves ~140px for Electron window controls) */}
        <div className="titlebar-drag-region" />
      </div>


      {/* ── Main Content ── */}
      <div className="app-content">
        {/* ── Sidebar + its resizer ── */}
        <Sidebar style={{ width: sidebarWidth, minWidth: sidebarWidth }} />
        <div
          className={`app-sidebar-resizer${isSidebarResizing ? ' resizing' : ''}`}
          onMouseDown={startSidebarResizing}
        />

        {/* ── Editor + Response ── */}
        <div className="app-main">
          {activeTabId ? (
            <>
              <div className="app-editor-panel" style={{ width: `${editorWidthPercent}%`, flex: 'none' }}>
                <RequestEditor />
              </div>
              <div
                className={`app-resizer ${isResizing ? 'resizing' : ''}`}
                onMouseDown={startResizing}
              />
              <div className="app-response-panel" style={{ width: `${100 - editorWidthPercent}%`, flex: 'none' }}>
                <ResponseViewer />
              </div>
            </>
          ) : (
            <div className="app-welcome">
              <div className="welcome-content animate-fadeInUp">
                <div className="welcome-icon">🐒</div>
                <h1 className="welcome-title">Welcome to MonkeyAPI</h1>
                <p className="welcome-subtitle">
                  Your local-first API testing client
                </p>
                <div className="welcome-features">
                  <div className="welcome-feature">
                    <Send size={18} />
                    <span>Send HTTP requests with full control</span>
                  </div>
                  <div className="welcome-feature">
                    <Zap size={18} />
                    <span>Chain requests with pre/post scripts</span>
                  </div>
                </div>
                <p className="welcome-hint">
                  Select a request from the sidebar or create a new one to get started (or press <kbd>Ctrl+K</kbd> for commands)
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Custom UI Dialogs ── */}
      {confirmDialog && (
        <ConfirmDialog
          isOpen={!!confirmDialog}
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmText={confirmDialog.confirmText}
          cancelText={confirmDialog.cancelText}
          isDanger={confirmDialog.isDanger}
          onConfirm={confirmDialog.onConfirm}
          onCancel={confirmDialog.onCancel}
        />
      )}

      {promptDialog && (
        <PromptDialog
          isOpen={!!promptDialog}
          title={promptDialog.title}
          message={promptDialog.message}
          defaultValue={promptDialog.defaultValue}
          placeholder={promptDialog.placeholder}
          confirmText={promptDialog.confirmText}
          cancelText={promptDialog.cancelText}
          onConfirm={promptDialog.onConfirm}
          onCancel={promptDialog.onCancel}
        />
      )}

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        actions={commandActions}
      />

      <QuickSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MainAppContent />
    </ToastProvider>
  );
}
