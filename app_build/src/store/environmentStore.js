import { create } from 'zustand';

/**
 * Environment Store — Manages environment variables per project
 */

const api = window.monkeyApi;

const useEnvironmentStore = create((set, get) => ({
  // ── State ──
  environments: [],
  activeEnvironment: null,
  runtimeVariables: {}, // Ephemeral variables set by scripts
  isLoading: false,

  // ── Actions ──

  /**
   * Load environments for a project
   */
  loadEnvironments: async (projectPath) => {
    set({ isLoading: true });
    try {
      const result = await api.env.getEnvironments(projectPath);
      if (result.success) {
        const envs = result.data || [];
        set({
          environments: envs,
          activeEnvironment: envs.length > 0 ? envs[0] : null,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      set({ isLoading: false });
    }
  },

  /**
   * Select an environment as active
   */
  selectEnvironment: (envName) => {
    const env = get().environments.find((e) => e.name === envName);
    if (env) {
      set({ activeEnvironment: env });
    }
  },

  /**
   * Get all merged variables (env + runtime)
   */
  getMergedVariables: () => {
    const { activeEnvironment, runtimeVariables } = get();
    return {
      ...(activeEnvironment?.variables || {}),
      ...runtimeVariables,
    };
  },

  /**
   * Set a runtime variable (ephemeral)
   */
  setRuntimeVariable: (key, value) => {
    set((state) => ({
      runtimeVariables: { ...state.runtimeVariables, [key]: value },
    }));
  },

  /**
   * Set multiple runtime variables at once
   */
  setRuntimeVariables: (vars) => {
    set((state) => ({
      runtimeVariables: { ...state.runtimeVariables, ...vars },
    }));
  },

  /**
   * Update an environment variable and persist
   */
  updateEnvVariable: async (projectPath, key, value) => {
    const { activeEnvironment, environments } = get();
    if (!activeEnvironment) return;

    const updated = {
      ...activeEnvironment,
      variables: { ...activeEnvironment.variables, [key]: value },
    };

    try {
      await api.env.saveEnvironment(projectPath, updated);
      set({
        activeEnvironment: updated,
        environments: environments.map((e) =>
          e.name === updated.name ? updated : e
        ),
      });
    } catch (error) {
      console.error('Failed to update env variable:', error);
    }
  },

  /**
   * Save/create an environment
   */
  saveEnvironment: async (projectPath, environment) => {
    try {
      const result = await api.env.saveEnvironment(projectPath, environment);
      if (result.success) {
        await get().loadEnvironments(projectPath);
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete an environment
   */
  deleteEnvironment: async (projectPath, envName) => {
    try {
      const result = await api.env.deleteEnvironment(projectPath, envName);
      if (result.success) {
        await get().loadEnvironments(projectPath);
      }
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Clear runtime variables
   */
  clearRuntimeVariables: () => set({ runtimeVariables: {} }),
}));

export default useEnvironmentStore;
