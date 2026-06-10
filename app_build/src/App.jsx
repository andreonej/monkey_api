import React, { useEffect } from 'react';
import Sidebar from './components/Sidebar/Sidebar';
import RequestEditor from './components/RequestEditor/RequestEditor';
import ResponseViewer from './components/ResponseViewer/ResponseViewer';
import useWorkspaceStore from './store/workspaceStore';
import useRequestStore from './store/requestStore';
import { Send, Zap } from 'lucide-react';
import './App.css';

/**
 * App — Main layout with 3-panel design
 * [Sidebar] | [Request Editor] | [Response Viewer]
 */
export default function App() {
  const { loadWorkspaces } = useWorkspaceStore();
  const { activeTabId, openTabs } = useRequestStore();

  useEffect(() => {
    loadWorkspaces();
  }, []);

  return (
    <div className="app-layout">
      {/* ── Titlebar ── */}
      <div className="app-titlebar">
        <div className="titlebar-logo">
          <span className="titlebar-logo-icon">🐒</span>
          <span className="titlebar-logo-text">MonkeyAPI</span>
        </div>
        <div className="titlebar-drag-region" />
      </div>

      {/* ── Main Content ── */}
      <div className="app-content">
        {/* ── Sidebar ── */}
        <Sidebar />

        {/* ── Editor + Response ── */}
        <div className="app-main">
          {activeTabId ? (
            <>
              <div className="app-editor-panel">
                <RequestEditor />
              </div>
              <div className="app-response-panel">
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
                  Select a request from the sidebar or create a new one to get started
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
