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

function cloneDefaultRequest() {
  const now = new Date().toISOString();
  return {
    ...DEFAULT_REQUEST,
    meta: {
      ...DEFAULT_REQUEST.meta,
      created: now,
      updated: now,
    },
    request: {
      ...DEFAULT_REQUEST.request,
      headers: [],
      params: { query: [], path: [] },
      auth: { ...DEFAULT_REQUEST.request.auth },
      body: { ...DEFAULT_REQUEST.request.body },
    },
    scripts: { ...DEFAULT_REQUEST.scripts },
  };
}

async function createUniqueRequestFile(parentPath, requestData) {
  const baseName = requestData.meta?.name?.trim() || 'New Request';
  const method = requestData.request?.method || 'GET';

  for (let index = 1; index <= 50; index += 1) {
    const name = index === 1 ? baseName : `${baseName} ${index}`;
    const result = await api.fs.createRequest(parentPath, name, method);
    if (result.success) {
      return { ...result, name };
    }
    if (!String(result.error || '').toLowerCase().includes('already exists')) {
      return result;
    }
  }

  return { success: false, error: 'Could not create a unique request file name' };
}

let saveDebounceTimeout = null;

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
  autoSaveEnabled: false,

  // ── Actions ──
  setAutoSave: (enabled) => set({ autoSaveEnabled: enabled }),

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
    const { activeTabId, requestData, openTabs, autoSaveEnabled, saveRequest } = get();
    if (!activeTabId) return;
    const current = requestData[activeTabId] || DEFAULT_REQUEST;
    const updated = deepMerge(current, updates);
    const newTabs = openTabs.map((t) =>
      t.id === activeTabId
        ? {
            ...t,
            isDirty: !autoSaveEnabled,
            name: updated.meta?.name || t.name,
            method: updated.request?.method || t.method,
          }
        : t
    );
    set({ requestData: { ...requestData, [activeTabId]: updated }, openTabs: newTabs });

    if (autoSaveEnabled) {
      if (saveDebounceTimeout) clearTimeout(saveDebounceTimeout);
      saveDebounceTimeout = setTimeout(() => {
        if (activeTabId && !activeTabId.startsWith('new-')) {
          saveRequest();
        }
      }, 800);
    }
  },

  /** Save the active request to disk */
  saveRequest: async () => {
    const { activeTabId, requestData, openTabs } = get();
    if (!activeTabId) return;
    const data = requestData[activeTabId];
    if (!data) return;
    try {
      const currentTab = openTabs.find((t) => t.id === activeTabId);
      const activeProject = useWorkspaceStore.getState().activeProject;
      let filePath = currentTab?.path || activeTabId;
      let finalData = data;

      if (!currentTab?.path || activeTabId.startsWith('new-')) {
        if (!activeProject?.path) {
          console.error('Cannot save new request: no active project selected');
          return;
        }

        const createResult = await createUniqueRequestFile(activeProject.path, data);
        if (!createResult.success) {
          console.error('Failed to create request file:', createResult.error);
          return;
        }

        filePath = createResult.data.path;
        finalData = {
          ...data,
          meta: {
            ...data.meta,
            name: createResult.name,
          },
        };
      }

      const result = await api.fs.writeRequest(filePath, finalData);
      if (result.success) {
        const nextRequestData = { ...requestData };
        delete nextRequestData[activeTabId];
        nextRequestData[filePath] = finalData;

        const newTabs = openTabs.map((t) => (
          t.id === activeTabId
            ? {
                ...t,
                id: filePath,
                path: filePath,
                name: finalData.meta?.name || t.name,
                method: finalData.request?.method || t.method,
                isDirty: false,
              }
            : t
        ));
        set({
          openTabs: newTabs,
          activeTabId: filePath,
          requestData: nextRequestData,
        });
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
      requestData: { ...state.requestData, [id]: cloneDefaultRequest() },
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
