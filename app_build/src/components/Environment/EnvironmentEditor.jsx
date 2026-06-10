import React, { useState } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import useEnvironmentStore from '../../store/environmentStore';
import { Plus, Trash2, Save, X } from 'lucide-react';

export default function EnvironmentEditor({ onClose }) {
  const { activeProject } = useWorkspaceStore();
  const {
    environments,
    saveEnvironment,
    deleteEnvironment
  } = useEnvironmentStore();

  const [selectedEnv, setSelectedEnv] = useState(environments[0] || null);
  const [newEnvName, setNewEnvName] = useState('');
  const [isCreatingEnv, setIsCreatingEnv] = useState(false);

  // Temporary state for variables of the selected environment
  const [variables, setVariables] = useState(() => {
    return selectedEnv ? Object.entries(selectedEnv.variables || {}).map(([k, v]) => ({ key: k, value: v })) : [];
  });

  const selectEnv = (env) => {
    setSelectedEnv(env);
    setVariables(env ? Object.entries(env.variables || {}).map(([k, v]) => ({ key: k, value: v })) : []);
  };

  const handleAddVariable = () => {
    setVariables([...variables, { key: '', value: '' }]);
  };

  const handleVariableChange = (index, field, value) => {
    const updated = [...variables];
    updated[index][field] = value;
    setVariables(updated);
  };

  const handleRemoveVariable = (index) => {
    setVariables(variables.filter((_, i) => i !== index));
  };

  const handleSaveEnv = async () => {
    if (!selectedEnv || !activeProject) return;

    // Convert variables list back to object
    const varsObj = {};
    for (const item of variables) {
      if (item.key.trim()) {
        varsObj[item.key.trim()] = item.value;
      }
    }

    const updatedEnv = {
      ...selectedEnv,
      variables: varsObj
    };

    const result = await saveEnvironment(activeProject.path, updatedEnv);
    if (result.success) {
      // Reload matching selected env
      setSelectedEnv(updatedEnv);
    } else {
      alert(`Error saving environment: ${result.error}`);
    }
  };

  const handleCreateEnv = async () => {
    if (!newEnvName.trim() || !activeProject) return;
    const newEnv = {
      name: newEnvName.trim(),
      variables: {}
    };
    const result = await saveEnvironment(activeProject.path, newEnv);
    if (result.success) {
      setNewEnvName('');
      setIsCreatingEnv(false);
      // Wait for store to update environments list, then select the new one
      const updatedList = [...environments, newEnv];
      selectEnv(newEnv);
    } else {
      alert(`Error creating environment: ${result.error}`);
    }
  };

  const handleDeleteEnv = async (envName) => {
    if (!activeProject || !confirm(`Are you sure you want to delete environment "${envName}"?`)) return;
    const result = await deleteEnvironment(activeProject.path, envName);
    if (result.success) {
      if (selectedEnv?.name === envName) {
        const nextEnv = environments.find(e => e.name !== envName) || null;
        selectEnv(nextEnv);
      }
    } else {
      alert(`Error deleting environment: ${result.error}`);
    }
  };

  return (
    <div className="modal-overlay animate-fadeIn" onClick={onClose}>
      <div
        className="modal-content flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ minWidth: '700px', height: '550px', maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-sm" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <h3 className="text-lg font-semibold">Manage Environments</h3>
          <button className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body Container */}
        <div className="flex-1 flex overflow-hidden gap-md py-md">
          {/* Sidebar - Env list */}
          <div className="flex flex-col gap-sm" style={{ width: '220px', borderRight: '1px solid var(--border-subtle)', paddingRight: '12px' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-tertiary)' }}>ENVIRONMENTS</span>
              {!isCreatingEnv && (
                <button className="btn-icon" style={{ padding: '3px' }} onClick={() => setIsCreatingEnv(true)}>
                  <Plus size={14} />
                </button>
              )}
            </div>

            {isCreatingEnv && (
              <div className="flex flex-col gap-xs p-xs" style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                <input
                  autoFocus
                  placeholder="Env name..."
                  value={newEnvName}
                  onChange={(e) => setNewEnvName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateEnv();
                    if (e.key === 'Escape') setIsCreatingEnv(false);
                  }}
                  style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                />
                <div className="flex justify-end gap-xs">
                  <button className="btn btn-ghost" style={{ padding: '2px 6px', fontSize: '0.75rem' }} onClick={() => setIsCreatingEnv(false)}>Cancel</button>
                  <button className="btn btn-primary" style={{ padding: '2px 6px', fontSize: '0.75rem' }} onClick={handleCreateEnv}>Add</button>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-auto flex flex-col gap-xs">
              {environments.map((env) => (
                <div
                  key={env.name}
                  className={`flex items-center justify-between p-sm pointer truncate ${selectedEnv?.name === env.name ? 'active' : ''}`}
                  onClick={() => selectEnv(env)}
                  style={{
                    background: selectedEnv?.name === env.name ? 'var(--bg-surface-active)' : 'transparent',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid ' + (selectedEnv?.name === env.name ? 'var(--accent-primary-30)' : 'transparent')
                  }}
                >
                  <span className="text-sm font-medium truncate" style={{ color: selectedEnv?.name === env.name ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {env.name}
                  </span>
                  <button
                    className="btn-icon hover:text-danger"
                    style={{ padding: '2px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteEnv(env.name);
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {environments.length === 0 && !isCreatingEnv && (
                <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
                  No environments. Click + to add.
                </div>
              )}
            </div>
          </div>

          {/* Active Env Detail Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {selectedEnv ? (
              <>
                <div className="flex justify-between items-center mb-md">
                  <div>
                    <h4 className="text-md font-semibold">{selectedEnv.name}</h4>
                    <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Define variables to use as {"{{variable_name}}"}</p>
                  </div>
                  <button className="btn btn-primary flex items-center gap-sm" onClick={handleSaveEnv}>
                    <Save size={14} />
                    Save variables
                  </button>
                </div>

                {/* Key-Value Editor list */}
                <div className="flex-1 overflow-auto pr-xs flex flex-col gap-xs">
                  <div className="flex items-center gap-sm text-xs font-semibold pb-xs" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-tertiary)' }}>
                    <div style={{ flex: 1 }}>Variable Key</div>
                    <div style={{ flex: 1 }}>Value</div>
                    <div style={{ width: '32px' }} />
                  </div>

                  {variables.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-sm">
                      <input
                        placeholder="Variable name (e.g. BASE_URL)"
                        value={item.key}
                        onChange={(e) => handleVariableChange(idx, 'key', e.target.value)}
                        className="mono font-medium"
                        style={{ flex: 1, fontSize: '0.8rem' }}
                      />
                      <input
                        placeholder="Value"
                        value={item.value}
                        onChange={(e) => handleVariableChange(idx, 'value', e.target.value)}
                        className="mono"
                        style={{ flex: 1, fontSize: '0.8rem' }}
                      />
                      <button
                        className="btn-icon hover:text-danger"
                        style={{ padding: '6px' }}
                        onClick={() => handleRemoveVariable(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  <button className="btn btn-ghost text-xs flex items-center gap-xs mt-sm self-start" onClick={handleAddVariable}>
                    <Plus size={14} />
                    Add Variable
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm" style={{ color: 'var(--text-tertiary)' }}>
                Select an environment from the sidebar or create a new one to edit.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-sm" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <button className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
