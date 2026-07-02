import React, { useState, useEffect } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import { X } from 'lucide-react';
import './ProjectSettingsModal.css';

const PLACEHOLDER_PRE_SCRIPT = `// ============================================================
// EJEMPLO: Obtener token de autenticación y guardarlo en vars
// ============================================================
//
// Obtiene el token guardado en variables de entorno.
// Si no existe o expiró, hace login y lo renueva.
//
// const existingToken = monkey.getEnvVar('ACCESS_TOKEN');
//
// if (!existingToken) {
//   try {
//     const loginResponse = await monkey.sendRequest({
//       method: 'POST',
//       url: monkey.getEnvVar('BASE_URL') + '/auth/login',
//       headers: { 'Content-Type': 'application/json' },
//       body: {
//         username: monkey.getEnvVar('API_USER'),
//         password: monkey.getEnvVar('API_PASS')
//       }
//     });
//
//     if (loginResponse.status === 200) {
//       const token = loginResponse.body.access_token;
//       // Guardar en variables de entorno del proyecto
//       monkey.setEnvVar('ACCESS_TOKEN', token);
//       console.log('✅ Token obtenido y guardado correctamente');
//     } else {
//       console.error('❌ Login fallido: ' + loginResponse.status);
//     }
//   } catch (err) {
//     console.error('❌ Error al obtener token: ' + err.message);
//   }
// }
//
// // Adjuntar token al header de la petición
// const token = monkey.getEnvVar('ACCESS_TOKEN');
// if (token) {
//   req.setHeader('Authorization', 'Bearer ' + token);
//   console.log('🔑 Token adjuntado al request');
// }`;

const PLACEHOLDER_POST_SCRIPT = `// ============================================================
// EJEMPLO: Capturar token de la respuesta y guardarlo en vars
// ============================================================
//
// Si el endpoint devuelve un token, lo guardamos en las
// variables de entorno para que otros requests lo reutilicen.
//
// if (res.status === 200 && res.body) {
//   // Guardar access token
//   if (res.body.access_token) {
//     monkey.setEnvVar('ACCESS_TOKEN', res.body.access_token);
//     console.log('✅ ACCESS_TOKEN guardado en variables de entorno');
//   }
//
//   // Guardar refresh token (si aplica)
//   if (res.body.refresh_token) {
//     monkey.setEnvVar('REFRESH_TOKEN', res.body.refresh_token);
//     console.log('✅ REFRESH_TOKEN guardado');
//   }
//
//   // Guardar datos del usuario (si aplica)
//   if (res.body.user?.id) {
//     monkey.setEnvVar('USER_ID', String(res.body.user.id));
//     monkey.setEnvVar('USER_EMAIL', res.body.user.email || '');
//   }
// } else {
//   console.error('❌ Error en respuesta: ' + res.status);
// }`;

export default function ProjectSettingsModal({ onClose }) {
  const { activeProject, updateProjectSettings } = useWorkspaceStore();

  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'pre-script' | 'post-script'
  const [name, setName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [description, setDescription] = useState('');
  const [preRequest, setPreRequest] = useState('');
  const [postResponse, setPostResponse] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (activeProject) {
      setName(activeProject.name || '');
      setBaseUrl(activeProject.baseUrl || '');
      setDescription(activeProject.description || '');
      setPreRequest(activeProject.scripts?.preRequest || '');
      setPostResponse(activeProject.scripts?.postResponse || '');
    }
  }, [activeProject]);

  if (!activeProject) return null;

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await updateProjectSettings({
        name: name.trim(),
        baseUrl: baseUrl.trim(),
        description: description.trim(),
        scripts: {
          preRequest,
          postResponse,
        },
      });
      onClose();
    } catch (error) {
      console.error('Failed to save project settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 1001 }}>
      <div className="modal-content" style={{ width: '800px', maxWidth: '92vw', display: 'flex', flexDirection: 'column', height: '82vh', maxHeight: '860px' }}>
        
        {/* Title & Close */}
        <div className="flex justify-between items-center mb-md">
          <h2 className="modal-title" style={{ margin: 0 }}>Project Settings</h2>
          <button className="btn-icon hover:text-primary" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="tab-list mb-md" style={{ background: 'transparent', padding: 0 }}>
          <button
            className={`tab-item ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
            style={{ padding: '8px 16px' }}
          >
            General
          </button>
          <button
            className={`tab-item ${activeTab === 'pre-script' ? 'active' : ''}`}
            onClick={() => setActiveTab('pre-script')}
            style={{ padding: '8px 16px' }}
          >
            Pre-Request Script
          </button>
          <button
            className={`tab-item ${activeTab === 'post-script' ? 'active' : ''}`}
            onClick={() => setActiveTab('post-script')}
            style={{ padding: '8px 16px' }}
          >
            Post-Response Script
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
          {activeTab === 'general' && (
            <div className="flex flex-col gap-md overflow-auto pr-xs">
              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Project Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My API Project"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Base URL</label>
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.example.com"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your project..."
                  rows={6}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    resize: 'none',
                    outline: 'none'
                  }}
                />
              </div>
            </div>
          )}

          {activeTab === 'pre-script' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minHeight: 0 }}>
              <div className="text-xs" style={{ color: 'var(--text-tertiary)', flexShrink: 0 }}>
                Se ejecuta <strong>antes</strong> de cada request del proyecto. Usa <code>monkey.sendRequest()</code> para llamar APIs, <code>monkey.setEnvVar(key, val)</code> para guardar variables.
              </div>
              <textarea
                className="mono p-sm"
                value={preRequest}
                onChange={(e) => setPreRequest(e.target.value)}
                placeholder={PLACEHOLDER_PRE_SCRIPT}
                style={{
                  flex: 1,
                  minHeight: 0,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-primary)',
                  fontFamily: 'monospace',
                  fontSize: '0.85rem',
                  lineHeight: '1.6',
                  resize: 'none',
                  outline: 'none',
                  tabSize: 2,
                  overflowY: 'auto'
                }}
              />
            </div>
          )}

          {activeTab === 'post-script' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minHeight: 0 }}>
              <div className="text-xs" style={{ color: 'var(--text-tertiary)', flexShrink: 0 }}>
                Se ejecuta <strong>después</strong> de cada respuesta del proyecto. Accede a <code>res.status</code>, <code>res.body</code> y usa <code>monkey.setEnvVar(key, val)</code> para persistir variables.
              </div>
              <textarea
                className="mono p-sm"
                value={postResponse}
                onChange={(e) => setPostResponse(e.target.value)}
                placeholder={PLACEHOLDER_POST_SCRIPT}
                style={{
                  flex: 1,
                  minHeight: 0,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-primary)',
                  fontFamily: 'monospace',
                  fontSize: '0.85rem',
                  lineHeight: '1.6',
                  resize: 'none',
                  outline: 'none',
                  tabSize: 2,
                  overflowY: 'auto'
                }}
              />
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="modal-actions mt-lg">
          <button className="btn btn-ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={isSaving || !name.trim()}>
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

      </div>
    </div>
  );
}
