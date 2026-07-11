import React from 'react';
import useRequestStore from '../../store/requestStore';
import UrlBar from './UrlBar';
import ParamsEditor from './ParamsEditor';
import HeadersEditor from './HeadersEditor';
import AuthEditor from './AuthEditor';
import BodyEditor from './BodyEditor';
import ScriptEditor from './ScriptEditor';
import ChainRunner from '../Chaining/ChainRunner';
import RawPreview from './RawPreview';
import { X, Play } from 'lucide-react';

export default function RequestEditor() {
  const {
    openTabs,
    activeTabId,
    setActiveTab,
    closeTab,
    activeEditorTab,
    setEditorTab
  } = useRequestStore();

  const currentTab = openTabs.find((t) => t.id === activeTabId);

  if (!currentTab) return null;

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-subtle)' }}>
      {/* ── Tabs Bar ── */}
      <div className="flex items-center overflow-x-auto" style={{ borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-primary)', height: '40px' }}>
        {openTabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-xs px-md pointer transition-all`}
            style={{
              height: '40px',
              borderRight: '1px solid var(--border-subtle)',
              background: tab.id === activeTabId ? 'var(--bg-secondary)' : 'transparent',
              color: tab.id === activeTabId ? 'var(--text-primary)' : 'var(--text-tertiary)',
              borderTop: '2px solid ' + (tab.id === activeTabId ? 'var(--accent-primary)' : 'transparent'),
              fontSize: '0.8rem',
              fontWeight: tab.id === activeTabId ? '600' : '400',
              position: 'relative'
            }}
          >
            <span className={`method-badge text-xs ${tab.method.toLowerCase()}`} style={{ fontSize: '0.62rem', padding: '1px 4px' }}>
              {tab.method}
            </span>
            <span className="truncate" style={{ maxWidth: '120px' }}>
              {tab.name}
            </span>
            {tab.isDirty && (
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: 'var(--accent-primary)',
                  display: 'inline-block'
                }}
              />
            )}
            <button
              className="btn-icon hover:text-primary"
              style={{ padding: '2px', marginLeft: '4px' }}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      {/* ── Request URL Bar ── */}
      <UrlBar />

      {/* ── Editor Sub-tabs ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="tab-list" style={{ background: 'var(--bg-secondary)' }}>
          <button
            className={`tab-item ${activeEditorTab === 'params' ? 'active' : ''}`}
            onClick={() => setEditorTab('params')}
          >
            Params
          </button>
          <button
            className={`tab-item ${activeEditorTab === 'headers' ? 'active' : ''}`}
            onClick={() => setEditorTab('headers')}
          >
            Headers
          </button>
          <button
            className={`tab-item ${activeEditorTab === 'auth' ? 'active' : ''}`}
            onClick={() => setEditorTab('auth')}
          >
            Auth
          </button>
          <button
            className={`tab-item ${activeEditorTab === 'body' ? 'active' : ''}`}
            onClick={() => setEditorTab('body')}
          >
            Body
          </button>
          <button
            className={`tab-item ${activeEditorTab === 'scripts' ? 'active' : ''}`}
            onClick={() => setEditorTab('scripts')}
          >
            Scripts & Tests
          </button>
          <button
            className={`tab-item ${activeEditorTab === 'chaining' ? 'active' : ''}`}
            onClick={() => setEditorTab('chaining')}
            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <Play size={12} style={{ color: 'var(--accent-secondary)' }} />
            Chaining
          </button>
          <button
            className={`tab-item ${activeEditorTab === 'preview' ? 'active' : ''}`}
            onClick={() => setEditorTab('preview')}
          >
            Raw Preview
          </button>
        </div>

        {/* ── Active Editor Content Panel ── */}
        <div className="flex-1 overflow-auto">
          {activeEditorTab === 'params' && <ParamsEditor />}
          {activeEditorTab === 'headers' && <HeadersEditor />}
          {activeEditorTab === 'auth' && <AuthEditor />}
          {activeEditorTab === 'body' && <BodyEditor />}
          {activeEditorTab === 'scripts' && <ScriptEditor />}
          {activeEditorTab === 'chaining' && <ChainRunner />}
          {activeEditorTab === 'preview' && <RawPreview />}
        </div>
      </div>
    </div>
  );
}
