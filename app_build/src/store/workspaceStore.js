import { create } from 'zustand';

/**
 * Workspace Store — Manages workspace & project navigation state
 */

// Check if running in Electron
const api = window.monkeyApi;

const useWorkspaceStore = create((set, get) => ({
  // ── State ──
  workspaces: [],
  activeWorkspace: null,
  activeProject: null,
  projectTree: [],
  isLoading: false,
  error: null,
  confirmDialog: null,
  promptDialog: null,

  // ── Actions ──
  showConfirm: (config) => set({ confirmDialog: config }),
  closeConfirm: () => set({ confirmDialog: null }),
  showPrompt: (config) => set({ promptDialog: config }),
  closePrompt: () => set({ promptDialog: null }),

  /**
   * Load all registered workspaces
   */
  loadWorkspaces: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await api.workspace.getAll();
      if (result.success) {
        set({ workspaces: result.data, isLoading: false });
        // Auto-select first workspace if none active
        if (!get().activeWorkspace && result.data.length > 0) {
          get().selectWorkspace(result.data[0]);
        }
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  /**
   * Select and load a workspace
   */
  selectWorkspace: async (workspace) => {
    set({ activeWorkspace: workspace, activeProject: null, projectTree: [], isLoading: true });
    try {
      const result = await api.fs.readWorkspace(workspace.path);
      if (result.success) {
        set({
          activeWorkspace: { ...workspace, ...result.data },
          isLoading: false,
        });
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  /**
   * Select and load a project within the active workspace
   */
  selectProject: async (project) => {
    set({ activeProject: project, isLoading: true });
    try {
      const result = await api.fs.readProject(project.path);
      if (result.success) {
        set({
          activeProject: { ...project, ...result.data },
          projectTree: result.data.tree || [],
          isLoading: false,
        });
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  /**
   * Refresh the current project tree
   */
  refreshProject: async () => {
    const project = get().activeProject;
    if (project) {
      await get().selectProject(project);
    }
  },

  /**
   * Create a new workspace
   */
  createWorkspace: async (parentPath, name) => {
    set({ isLoading: true, error: null });
    try {
      const result = await api.workspace.create(parentPath, name);
      if (result.success) {
        await get().loadWorkspaces();
        return result;
      }
      set({ isLoading: false, error: result.error });
      return result;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      return { success: false, error: error.message };
    }
  },

  /**
   * Add an existing directory as workspace
   */
  addWorkspace: async () => {
    set({ isLoading: true, error: null });
    try {
      const dirPath = await api.workspace.selectDirectory();
      if (!dirPath) {
        set({ isLoading: false });
        return { success: false, error: 'No directory selected' };
      }

      const result = await api.workspace.add(dirPath);
      if (result.success) {
        await get().loadWorkspaces();
      } else {
        set({ isLoading: false, error: result.error });
      }
      return result;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      return { success: false, error: error.message };
    }
  },

  /**
   * Create a new project in the active workspace
   */
  createProject: async (name) => {
    const workspace = get().activeWorkspace;
    if (!workspace) return { success: false, error: 'No workspace selected' };

    try {
      const result = await api.fs.createProject(workspace.path, name);
      if (result.success) {
        await get().selectWorkspace(workspace);
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Create a new folder in the project
   */
  createFolder: async (parentPath, name) => {
    try {
      const result = await api.fs.createFolder(parentPath, name);
      if (result.success) {
        await get().refreshProject();
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Create a new request in the project
   */
  createRequest: async (parentPath, name, method = 'GET') => {
    try {
      const result = await api.fs.createRequest(parentPath, name, method);
      if (result.success) {
        await get().refreshProject();
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  previewImport: async (payload) => {
    try {
      return await api.import.preview(payload);
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  commitImport: async (payload) => {
    try {
      const result = await api.import.commit(payload);
      if (result.success) {
        await get().refreshProject();
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  cloneRequest: async (sourcePath, targetPath, name) => {
    try {
      const result = await api.import.cloneRequest({ sourcePath, targetPath, name });
      if (result.success) {
        await get().refreshProject();
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete an item (file or folder)
   */
  deleteItem: async (itemPath) => {
    try {
      const result = await api.fs.deleteItem(itemPath);
      if (result.success) {
        await get().refreshProject();
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Rename an item
   */
  renameItem: async (oldPath, newName) => {
    try {
      const result = await api.fs.renameItem(oldPath, newName);
      if (result.success) {
        await get().refreshProject();
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Update active project settings
   */
  updateProjectSettings: async (settings) => {
    const workspace = get().activeWorkspace;
    const project = get().activeProject;
    if (!workspace || !project) return { success: false, error: 'No active project' };

    try {
      const result = await api.fs.updateProject(project.path, settings);
      if (result.success) {
        const updatedProject = { ...project, ...result.data };
        const updatedProjects = (workspace.projects || []).map((p) =>
          p.path === project.path ? { ...p, ...result.data } : p
        );
        set({
          activeProject: updatedProject,
          activeWorkspace: { ...workspace, projects: updatedProjects }
        });
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  clearError: () => set({ error: null }),
}));

export default useWorkspaceStore;
