import React, { useEffect, useState } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import useEnvironmentStore from '../../store/environmentStore';
import { Globe, Settings, Plus, Eye, Trash2 } from 'lucide-react';
import EnvironmentEditor from './EnvironmentEditor';

/** Dot de color para identificar visualmente cada entorno */
function EnvDot({ color, size = 9 }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        background: color || 'var(--text-tertiary)',
        flexShrink: 0,
        boxShadow: color ? `0 0 5px ${color}80` : 'none',
      }}
    />
  );
}

export default function EnvironmentSelector() {
  const { activeProject } = useWorkspaceStore();
  const {
    environments,
    activeEnvironment,
    loadEnvironments,
    selectEnvironment,
    runtimeVariables
  } = useEnvironmentStore();

  const [isOpen, setIsOpen] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [showVariablesInspector, setShowVariablesInspector] = useState(false);

  useEffect(() => {
    if (activeProject?.path) {
      loadEnvironments(activeProject.path);
    }
  }, [activeProject?.path]);

  // Listen for Command Palette "Manage Environments" action
  useEffect(() => {
    const openEnv = () => setShowEditor(true);
    window.addEventListener('monkeyapi:open-environments', openEnv);
    return () => window.removeEventListener('monkeyapi:open-environments', openEnv);
  }, []);


  if (!activeProject) return null;

  return (
    <div className="relative">
      <div className="flex items-center gap-xs">
        {/* Environment Dropdown Trigger */}
        <button
          className="btn btn-ghost flex items-center gap-xs text-xs tooltip"
          data-tooltip="Select Environment"
          onClick={() => setIsOpen(!isOpen)}
          style={{
            padding: '4px 8px',
            border: '1px solid var(--border-subtle)',
            borderLeft: activeEnvironment ? `3px solid ${activeEnvironment.color || 'var(--accent-secondary)'}` : '1px solid var(--border-subtle)',
          }}
        >
          {activeEnvironment
            ? <EnvDot color={activeEnvironment.color} />
            : <Globe size={13} style={{ color: 'var(--text-tertiary)' }} />
          }
          <span className="truncate" style={{ maxWidth: '110px' }}>
            {activeEnvironment ? activeEnvironment.name : 'No Environment'}
          </span>
        </button>

        {/* Quick Inspector Button */}
        <button
          className="btn-icon tooltip"
          data-tooltip="Variable Inspector"
          onClick={() => setShowVariablesInspector(!showVariablesInspector)}
          style={{ padding: '5px' }}
        >
          <Eye size={14} />
        </button>

        {/* Manage Button */}
        <button
          className="btn-icon tooltip"
          data-tooltip="Manage Environments"
          onClick={() => setShowEditor(true)}
          style={{ padding: '5px' }}
        >
          <Settings size={14} />
        </button>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          <div
            className="animate-fadeIn"
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              zIndex: 1001,
              minWidth: '180px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-lg)',
              padding: '4px',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div className="text-xs font-semibold px-2 py-1" style={{ color: 'var(--text-tertiary)' }}>
              ENVIRONMENTS
            </div>
            <button
              className={`context-menu-item w-full flex items-center gap-sm ${!activeEnvironment ? 'active font-semibold' : ''}`}
              onClick={() => {
                selectEnvironment(null);
                setIsOpen(false);
              }}
              style={{ color: !activeEnvironment ? 'var(--accent-primary)' : 'inherit' }}
            >
              <EnvDot color={null} />
              No Environment
            </button>
            {environments.map((env) => (
              <button
                key={env.name}
                className={`context-menu-item w-full flex items-center gap-sm ${activeEnvironment?.name === env.name ? 'active font-semibold' : ''}`}
                onClick={() => {
                  selectEnvironment(env.name);
                  setIsOpen(false);
                }}
                style={{ color: activeEnvironment?.name === env.name ? 'var(--accent-primary)' : 'inherit' }}
              >
                <EnvDot color={env.color} />
                {env.name}
              </button>
            ))}
            <div className="context-menu-separator" />
            <button
              className="context-menu-item w-full"
              onClick={() => {
                setShowEditor(true);
                setIsOpen(false);
              }}
            >
              <Plus size={12} />
              Manage...
            </button>
          </div>
          <div className="context-menu-backdrop" onClick={() => setIsOpen(false)} />
        </>
      )}


      {/* Variables Inspector Modal */}
      {showVariablesInspector && (
        <div className="modal-overlay" onClick={() => setShowVariablesInspector(false)}>
          <div className="modal-content animate-fadeInUp" onClick={(e) => e.stopPropagation()} style={{ minWidth: '500px' }}>
            <h3 className="modal-title flex items-center gap-sm">
              <Eye size={18} style={{ color: 'var(--accent-secondary)' }} />
              Variables Inspector
            </h3>
            
            <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
              <div className="mb-md">
                <div className="text-xs font-semibold mb-xs" style={{ color: 'var(--text-tertiary)' }}>
                  ACTIVE ENVIRONMENT VARIABLES ({activeEnvironment ? activeEnvironment.name : 'None'})
                </div>
                {activeEnvironment && Object.keys(activeEnvironment.variables || {}).length > 0 ? (
                  <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                        <th style={{ padding: '6px', color: 'var(--text-tertiary)' }}>Variable</th>
                        <th style={{ padding: '6px', color: 'var(--text-tertiary)' }}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(activeEnvironment.variables).map(([k, v]) => (
                        <tr key={k} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td className="mono" style={{ padding: '6px', color: 'var(--text-primary)' }}>{k}</td>
                          <td className="mono" style={{ padding: '6px', color: 'var(--accent-secondary)' }}>{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-xs text-center py-md" style={{ color: 'var(--text-tertiary)' }}>
                    No environment variables active.
                  </div>
                )}
              </div>

              <div style={{ marginTop: '20px' }}>
                <div className="text-xs font-semibold mb-xs" style={{ color: 'var(--text-tertiary)' }}>
                  RUNTIME / SCRIPTS VARIABLES (Ephemeral)
                </div>
                {Object.keys(runtimeVariables).length > 0 ? (
                  <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                        <th style={{ padding: '6px', color: 'var(--text-tertiary)' }}>Variable</th>
                        <th style={{ padding: '6px', color: 'var(--text-tertiary)' }}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(runtimeVariables).map(([k, v]) => (
                        <tr key={k} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td className="mono" style={{ padding: '6px', color: 'var(--text-primary)' }}>{k}</td>
                          <td className="mono" style={{ padding: '6px', color: 'var(--accent-primary)' }}>{JSON.stringify(v)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-xs text-center py-md" style={{ color: 'var(--text-tertiary)' }}>
                    No runtime variables set.
                  </div>
                )}
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowVariablesInspector(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Environment Manager Modal */}
      {showEditor && (
        <EnvironmentEditor onClose={() => setShowEditor(false)} />
      )}
    </div>
  );
}
