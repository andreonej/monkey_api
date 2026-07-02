import { create } from 'zustand';
import useWorkspaceStore from './workspaceStore';

/**
 * Request Store — Manages the currently active request(s), tabs, and editing state
 */

const api = window.monkeyApi;

// ---------------------------------------------------------------------------
// Utility: deep merge (simple version for our use case)
// ---------------------------------------------------------------------------
function deepMerge(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object'
    ) {
      result[key] = deepMerge(target[key], source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

const DEFAULT_REQUEST = {
  meta: {
    name: 'New Request',
    description: '',
    seq: 1,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  },
  request: {
    method: 'GET',
    url: '',
    headers: {},
    params: { query: [], path: [] },
    auth: { type: 'none' },
    body: { type: 'none', content: '' },
  },
  scripts: {
    preRequest: '',
    postResponse: '',
  },
  tests: '',
};

// ---------------------------------------------------------------------------
// Zustand store definition
// ---------------------------------------------------------------------------
const useRequestStore = create((set, get) => ({
  // ── State ──
  openTabs: [], // [{ id, name, method, path, isDirty }]
  activeTabId: null,
  requestData: {}, // { [tabId]: requestObject }
  activeEditorTab: 'params', // 'params' | 'headers' | 'auth' | 'body' | 'scripts' | 'tests'
  logs: [], // recent request/response logs (max 50)

  // ── Actions ──
  /** Open a request file and add it as a tab */
  openRequest: async (item) => {
    const { openTabs, requestData } = get();
    const existingTab = openTabs.find((t) => t.id === item.path);
    if (existingTab) {
      set({ activeTabId: existingTab.id });
      return;
    }
    try {
      const result = await api.fs.readRequest(item.path);
      if (result.success) {
        const newTab = {
          id: item.path,
          name: result.data.meta?.name || item.name,
          method: result.data.request?.method || 'GET',
          path: item.path,
          isDirty: false,
        };
        set({
          openTabs: [...openTabs, newTab],
          activeTabId: newTab.id,
          requestData: { ...requestData, [newTab.id]: result.data },
        });
      }
    } catch (error) {
      console.error('Failed to open request:', error);
    }
  },

  /** Close a tab */
  closeTab: (tabId) => {
    const { openTabs, activeTabId, requestData } = get();
    const newTabs = openTabs.filter((t) => t.id !== tabId);
    const newData = { ...requestData };
    delete newData[tabId];
    let newActiveId = activeTabId;
    if (activeTabId === tabId) {
      const idx = openTabs.findIndex((t) => t.id === tabId);
      newActiveId = newTabs[Math.min(idx, newTabs.length - 1)]?.id || null;
    }
    set({ openTabs: newTabs, activeTabId: newActiveId, requestData: newData });
  },

  /** Switch active tab */
  setActiveTab: (tabId) => set({ activeTabId: tabId }),

  /** Set the active editor sub‑tab */
  setEditorTab: (tab) => set({ activeEditorTab: tab }),

  /** Update the request data for the active tab */
  updateRequest: (updates) => {
    const { activeTabId, requestData, openTabs } = get();
    if (!activeTabId) return;
    const current = requestData[activeTabId] || DEFAULT_REQUEST;
    const updated = deepMerge(current, updates);
    const newTabs = openTabs.map((t) =>
      t.id === activeTabId ? { ...t, isDirty: true, method: updated.request?.method || t.method } : t
    );
    set({ requestData: { ...requestData, [activeTabId]: updated }, openTabs: newTabs });
  },

  /** Save the active request to disk */
  saveRequest: async () => {
    const { activeTabId, requestData, openTabs } = get();
    if (!activeTabId) return;
    const data = requestData[activeTabId];
    if (!data) return;
    try {
      const result = await api.fs.writeRequest(activeTabId, data);
      if (result.success) {
        const newTabs = openTabs.map((t) => (t.id === activeTabId ? { ...t, isDirty: false } : t));
        set({ openTabs: newTabs });
        // Refresh project tree to update sidebar method badges/names
        await useWorkspaceStore.getState().refreshProject();
      }
    } catch (error) {
      console.error('Failed to save request:', error);
    }
  },

  /** Get the active request data */
  getActiveRequest: () => {
    const { activeTabId, requestData } = get();
    if (!activeTabId) return null;
    return requestData[activeTabId] || null;
  },

  /** Create a new unsaved request tab */
  newRequest: () => {
    const id = `new-${Date.now()}`;
    const newTab = { id, name: 'New Request', method: 'GET', path: null, isDirty: true };
    set((state) => ({
      openTabs: [...state.openTabs, newTab],
      activeTabId: id,
      requestData: { ...state.requestData, [id]: { ...DEFAULT_REQUEST } },
    }));
  },

  // ── Logging ──
  /** Add a request/response log (max 50 recent entries) */
  addLog: (log) => set((state) => ({ logs: [log, ...state.logs].slice(0, 50) })),
}));

// Register global IPC listener for request/response logs (once).
if (typeof window !== 'undefined') {
  const registerListener = () => {
    if (window.monkeyApi && typeof window.monkeyApi.onRequestResponseLog === 'function') {
      window.monkeyApi.onRequestResponseLog((log) => {
        console.log('IPC Log received in store (ready):', log);
        useRequestStore.getState().addLog(log);
      });
    } else {
      // Retry after a short delay until the API is ready
      setTimeout(registerListener, 100);
    }
  };
  registerListener();
}


export default useRequestStore;
export { DEFAULT_REQUEST };
