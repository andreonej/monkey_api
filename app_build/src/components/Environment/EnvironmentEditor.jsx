import React, { useState, useEffect } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import useEnvironmentStore, { ENV_COLOR_PALETTE, getNextColor } from '../../store/environmentStore';
import { useToast } from '../UI/ToastProvider';
import { Plus, Trash2, Save, X, Copy, Pencil, Check } from 'lucide-react';

// ── Color Picker ─────────────────────────────────────────────────────────────
function ColorPicker({ value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
      {ENV_COLOR_PALETTE.map((color) => (
        <button
          key={color}
          onClick={() => onChange(color)}
          title={color}
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: color,
            border: value === color ? '2px solid white' : '2px solid transparent',
            outline: value === color ? `3px solid ${color}` : 'none',
            outlineOffset: '2px',
            cursor: 'pointer',
            padding: 0,
            flexShrink: 0,
            transition: 'transform 0.15s ease, outline 0.1s ease',
            transform: value === color ? 'scale(1.25)' : 'scale(1)',
          }}
        />
      ))}
    </div>
  );
}

// ── Environment Badge ─────────────────────────────────────────────────────────
function EnvBadge({ color, size = 10 }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        background: color || 'var(--text-tertiary)',
        flexShrink: 0,
        boxShadow: color ? `0 0 6px ${color}70` : 'none',
      }}
    />
  );
}

// ── Section Label ─────────────────────────────────────────────────────────────
function SectionLabel({ children }) {
  return (
    <div
      className="text-xs font-semibold"
      style={{ color: 'var(--text-tertiary)', letterSpacing: '0.06em', marginBottom: '10px' }}
    >
      {children}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function EnvironmentEditor({ onClose }) {
  const { activeProject, showConfirm, closeConfirm } = useWorkspaceStore();
  const { showToast } = useToast();
  const {
    environments,
    saveEnvironment,
    deleteEnvironment,
    cloneEnvironment,
  } = useEnvironmentStore();

  const [selectedEnv, setSelectedEnv] = useState(environments[0] || null);
  const [newEnvName, setNewEnvName] = useState('');
  const [isCreatingEnv, setIsCreatingEnv] = useState(false);

  // Editable fields — local state, committed on Save
  const [editName, setEditName] = useState(selectedEnv?.name || '');
  const [editColor, setEditColor] = useState(selectedEnv?.color || ENV_COLOR_PALETTE[0]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [variables, setVariables] = useState(() =>
    selectedEnv
      ? Object.entries(selectedEnv.variables || {}).map(([k, v]) => ({ key: k, value: v }))
      : []
  );

  // Keep selectedEnv in sync when the store's environments list updates
  // (e.g. after save/clone calls loadEnvironments)
  useEffect(() => {
    if (selectedEnv) {
      const fresh = environments.find((e) => e.name === selectedEnv.name);
      if (fresh) {
        setSelectedEnv(fresh);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [environments]);

  const selectEnv = (env) => {
    setSelectedEnv(env);
    setEditName(env?.name || '');
    setEditColor(env?.color || ENV_COLOR_PALETTE[0]);
    setIsEditingName(false);
    setVariables(
      env ? Object.entries(env.variables || {}).map(([k, v]) => ({ key: k, value: v })) : []
    );
  };

  // ── Variable helpers ──────────────────────────────────────────────────────
  const handleAddVariable = () => setVariables([...variables, { key: '', value: '' }]);

  const handleVariableChange = (index, field, value) => {
    const updated = [...variables];
    updated[index][field] = value;
    setVariables(updated);
  };

  const handleRemoveVariable = (index) =>
    setVariables(variables.filter((_, i) => i !== index));

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSaveEnv = async () => {
    if (!selectedEnv || !activeProject) return;

    const trimmedName = editName.trim();
    if (!trimmedName) return;

    const varsObj = {};
    for (const item of variables) {
      if (item.key.trim()) {
        varsObj[item.key.trim()] = item.value;
      }
    }

    const nameChanged = trimmedName !== selectedEnv.name;

    if (nameChanged) {
      await deleteEnvironment(activeProject.path, selectedEnv.name);
    }

    const updatedEnv = {
      ...selectedEnv,
      name: trimmedName,
      color: editColor,
      variables: varsObj,
    };

    const result = await saveEnvironment(activeProject.path, updatedEnv);
    if (result.success) {
      setSelectedEnv(updatedEnv);
      setIsEditingName(false);
      showToast('Environment saved successfully', 'success');
    } else {
      showToast(`Error saving environment: ${result.error}`, 'error');
    }
  };

  // ── Create ────────────────────────────────────────────────────────────────
  const handleCreateEnv = async () => {
    if (!newEnvName.trim() || !activeProject) return;
    const usedColors = environments.map((e) => e.color).filter(Boolean);
    const newEnv = {
      name: newEnvName.trim(),
      color: getNextColor(usedColors),
      variables: {},
    };
    const result = await saveEnvironment(activeProject.path, newEnv);
    if (result.success) {
      setNewEnvName('');
      setIsCreatingEnv(false);
      selectEnv(newEnv);
      showToast('Environment created successfully', 'success');
    } else {
      showToast(`Error creating environment: ${result.error}`, 'error');
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDeleteEnv = (envName) => {
    if (!activeProject) return;
    showConfirm({
      title: 'Delete Environment',
      message: `Are you sure you want to delete the environment "${envName}"? This action cannot be undone.`,
      confirmText: 'Delete',
      isDanger: true,
      onConfirm: async () => {
        closeConfirm();
        const result = await deleteEnvironment(activeProject.path, envName);
        if (result.success) {
          showToast(`Environment "${envName}" deleted`, 'success');
          if (selectedEnv?.name === envName) {
            const nextEnv = environments.find((e) => e.name !== envName) || null;
            selectEnv(nextEnv);
          }
        } else {
          showToast(`Error deleting environment: ${result.error}`, 'error');
        }
      },
      onCancel: () => closeConfirm(),
    });
  };

  // ── Clone ─────────────────────────────────────────────────────────────────
  const handleCloneEnv = async (envName) => {
    if (!activeProject) return;
    const result = await cloneEnvironment(activeProject.path, envName);
    if (result.success) {
      showToast('Environment cloned successfully', 'success');
    } else {
      showToast(`Error cloning environment: ${result.error}`, 'error');
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="modal-overlay animate-fadeIn" onClick={onClose}>
      <div
        className="modal-content flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ minWidth: '780px', width: '900px', maxWidth: '95vw', height: '82vh', maxHeight: '840px' }}
      >
        {/* ── Header ─────────────────────────────────────────────── */}
        <div
          className="flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '14px', marginBottom: '4px', flexShrink: 0 }}
        >
          <h3 className="text-lg font-semibold">Manage Environments</h3>
          <button className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* ── Body ───────────────────────────────────────────────── */}
        <div className="flex-1 flex overflow-hidden" style={{ minHeight: 0, gap: '0' }}>

          {/* Left sidebar */}
          <div
            className="flex flex-col"
            style={{
              width: '240px',
              flexShrink: 0,
              borderRight: '1px solid var(--border-subtle)',
              paddingRight: '16px',
              paddingTop: '16px',
              gap: '10px',
            }}
          >
            {/* Header row */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-tertiary)', letterSpacing: '0.06em' }}>
                ENVIRONMENTS
              </span>
              {!isCreatingEnv && (
                <button
                  className="btn-icon tooltip"
                  data-tooltip="Nuevo entorno"
                  style={{ padding: '4px' }}
                  onClick={() => setIsCreatingEnv(true)}
                >
                  <Plus size={14} />
                </button>
              )}
            </div>

            {/* New env inline form */}
            {isCreatingEnv && (
              <div
                className="flex flex-col"
                style={{
                  background: 'var(--bg-input)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  padding: '10px',
                  gap: '8px',
                }}
              >
                <input
                  autoFocus
                  placeholder="Nombre del entorno..."
                  value={newEnvName}
                  onChange={(e) => setNewEnvName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateEnv();
                    if (e.key === 'Escape') setIsCreatingEnv(false);
                  }}
                  style={{ fontSize: '0.82rem', padding: '5px 9px' }}
                />
                <div className="flex justify-end" style={{ gap: '6px' }}>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '3px 8px', fontSize: '0.75rem' }}
                    onClick={() => setIsCreatingEnv(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ padding: '3px 8px', fontSize: '0.75rem' }}
                    onClick={handleCreateEnv}
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            {/* Env list */}
            <div className="flex-1 overflow-auto flex flex-col" style={{ minHeight: 0, gap: '4px' }}>
              {environments.map((env) => {
                const isActive = selectedEnv?.name === env.name;
                return (
                  <div
                    key={env.name}
                    onClick={() => selectEnv(env)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '9px',
                      padding: '8px 11px',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      background: isActive ? 'var(--bg-surface-active)' : 'transparent',
                      border: `1px solid ${isActive ? (env.color || '#888') + '55' : 'transparent'}`,
                      transition: 'background 0.15s ease, border-color 0.15s ease',
                    }}
                  >
                    <EnvBadge color={env.color} size={10} />
                    <span
                      className="text-sm font-medium truncate flex-1"
                      style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                    >
                      {env.name}
                    </span>
                    <div className="flex items-center" style={{ gap: '3px', flexShrink: 0 }}>
                      <button
                        className="btn-icon tooltip"
                        data-tooltip="Clonar"
                        style={{ padding: '3px', opacity: 0.4 }}
                        onClick={(e) => { e.stopPropagation(); handleCloneEnv(env.name); }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.4')}
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        className="btn-icon tooltip"
                        data-tooltip="Eliminar"
                        style={{ padding: '3px', opacity: 0.4, color: '#f87171' }}
                        onClick={(e) => { e.stopPropagation(); handleDeleteEnv(env.name); }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.4')}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {environments.length === 0 && !isCreatingEnv && (
                <div className="text-xs text-center" style={{ color: 'var(--text-tertiary)', paddingTop: '32px' }}>
                  Sin entornos. Haz clic en + para crear uno.
                </div>
              )}
            </div>
          </div>

          {/* ── Right: Detail panel ──────────────────────────────── */}
          <div
            className="flex-1 flex flex-col overflow-hidden"
            style={{ minHeight: 0, paddingLeft: '24px', paddingTop: '16px' }}
          >
            {selectedEnv ? (
              <>
                {/* ── 1. Name ────────────────────────────────────── */}
                <div style={{ marginBottom: '20px', flexShrink: 0 }}>
                  <SectionLabel>NOMBRE DEL ENTORNO</SectionLabel>
                  <div className="flex items-center" style={{ gap: '8px' }}>
                    <EnvBadge color={editColor} size={14} />
                    {isEditingName ? (
                      <>
                        <input
                          autoFocus
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') setIsEditingName(false);
                            if (e.key === 'Escape') {
                              setEditName(selectedEnv.name);
                              setIsEditingName(false);
                            }
                          }}
                          style={{
                            flex: 1,
                            fontSize: '1rem',
                            fontWeight: 600,
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--radius-md)',
                            padding: '5px 10px',
                            color: 'var(--text-primary)',
                            outline: 'none',
                          }}
                        />
                        <button
                          className="btn-icon tooltip"
                          data-tooltip="Confirmar nombre"
                          onClick={() => setIsEditingName(false)}
                          style={{ color: '#4ade80', padding: '4px' }}
                        >
                          <Check size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <h4 className="text-md font-semibold" style={{ flex: 1 }}>
                          {editName || selectedEnv.name}
                        </h4>
                        <button
                          className="btn-icon tooltip"
                          data-tooltip="Editar nombre"
                          onClick={() => { setEditName(selectedEnv.name); setIsEditingName(true); }}
                          style={{ opacity: 0.5, padding: '4px' }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.5')}
                        >
                          <Pencil size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* ── 2. Color picker ────────────────────────────── */}
                <div style={{ marginBottom: '20px', flexShrink: 0 }}>
                  <SectionLabel>COLOR DEL ENTORNO</SectionLabel>
                  <ColorPicker value={editColor} onChange={setEditColor} />
                </div>

                {/* ── 3. Usage hint ──────────────────────────────── */}
                <div
                  style={{
                    marginBottom: '20px',
                    flexShrink: 0,
                    background: 'var(--bg-input)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    padding: '10px 14px',
                  }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    Usa las variables en tus requests como{' '}
                    <code
                      style={{
                        background: 'rgba(255,255,255,0.08)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        color: editColor || 'var(--accent-secondary)',
                        fontFamily: 'monospace',
                      }}
                    >
                      {'{{NOMBRE_VARIABLE}}'}
                    </code>
                  </span>
                </div>

                {/* ── 4. Variables ───────────────────────────────── */}
                <div className="flex-1 overflow-auto flex flex-col" style={{ minHeight: 0 }}>
                  {/* Column headers */}
                  <div
                    className="flex items-center text-xs font-semibold"
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      paddingBottom: '8px',
                      marginBottom: '8px',
                      color: 'var(--text-tertiary)',
                      flexShrink: 0,
                      gap: '10px',
                    }}
                  >
                    <div style={{ flex: 1 }}>Variable</div>
                    <div style={{ flex: 1 }}>Valor</div>
                    <div style={{ width: '34px' }} />
                  </div>

                  {/* Variable rows */}
                  <div className="flex flex-col" style={{ gap: '6px', overflowY: 'auto', flex: 1 }}>
                    {variables.map((item, idx) => (
                      <div key={idx} className="flex items-center" style={{ gap: '10px' }}>
                        <input
                          placeholder="NOMBRE_VARIABLE"
                          value={item.key}
                          onChange={(e) => handleVariableChange(idx, 'key', e.target.value)}
                          className="mono font-medium"
                          style={{ flex: 1, fontSize: '0.82rem' }}
                        />
                        <input
                          placeholder="valor"
                          value={item.value}
                          onChange={(e) => handleVariableChange(idx, 'value', e.target.value)}
                          className="mono"
                          style={{ flex: 1, fontSize: '0.82rem' }}
                        />
                        <button
                          className="btn-icon"
                          style={{ padding: '6px', opacity: 0.5, color: '#f87171' }}
                          onClick={() => handleRemoveVariable(idx)}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.5')}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}

                    <button
                      className="btn btn-ghost text-xs flex items-center"
                      style={{ gap: '6px', marginTop: '8px', alignSelf: 'flex-start' }}
                      onClick={handleAddVariable}
                    >
                      <Plus size={14} />
                      Agregar Variable
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div
                className="flex-1 flex items-center justify-center text-sm"
                style={{ color: 'var(--text-tertiary)' }}
              >
                Selecciona un entorno o crea uno nuevo.
              </div>
            )}
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────────────────── */}
        <div
          className="flex justify-between items-center"
          style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px', marginTop: '4px', flexShrink: 0 }}
        >
          <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            {selectedEnv ? `${variables.filter(v => v.key.trim()).length} variable(s) definidas` : ''}
          </div>
          <div className="flex items-center" style={{ gap: '10px' }}>
            <button className="btn btn-ghost" onClick={onClose}>
              Cerrar
            </button>
            {selectedEnv && (
              <button className="btn btn-primary flex items-center" style={{ gap: '8px' }} onClick={handleSaveEnv}>
                <Save size={14} />
                Guardar cambios
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
