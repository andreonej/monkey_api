import { create } from 'zustand';

/**
 * Paleta de colores predefinida para entornos.
 * Se asigna automáticamente en rotación al crear o clonar entornos.
 */
export const ENV_COLOR_PALETTE = [
  '#4ade80', // verde - local/dev
  '#60a5fa', // azul - staging
  '#f87171', // rojo - production
  '#fb923c', // naranja
  '#a78bfa', // violeta
  '#f472b6', // rosa
  '#22d3ee', // cyan
  '#fbbf24', // amarillo
  '#a3e635', // lima
  '#818cf8', // índigo
  '#34d399', // esmeralda
  '#f59e0b', // ámbar
];

/**
 * Retorna el siguiente color de la paleta que no esté siendo usado.
 * @param {Array} usedColors - colores actualmente en uso
 */
export function getNextColor(usedColors = []) {
  const available = ENV_COLOR_PALETTE.filter((c) => !usedColors.includes(c));
  if (available.length > 0) return available[0];
  // Si todos están usados, rotar por índice
  return ENV_COLOR_PALETTE[usedColors.length % ENV_COLOR_PALETTE.length];
}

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
        const currentActive = get().activeEnvironment;

        // Preserve the current active env (by name) so that save/clone
        // operations don't reset the selection back to the first item.
        let newActive;
        if (currentActive) {
          newActive = envs.find((e) => e.name === currentActive.name) || envs[0] || null;
        } else {
          newActive = envs[0] || null;
        }

        set({ environments: envs, activeEnvironment: newActive, isLoading: false });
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
    if (envName === null) {
      set({ activeEnvironment: null });
      return;
    }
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
    set((state) => {
      const next = { ...state.runtimeVariables };
      if (value === undefined) {
        delete next[key];
      } else {
        next[key] = value;
      }
      return { runtimeVariables: next };
    });
  },

  /**
   * Set multiple runtime variables at once
   */
  setRuntimeVariables: (vars) => {
    set((state) => {
      const next = { ...state.runtimeVariables };
      for (const [key, value] of Object.entries(vars || {})) {
        if (value === undefined) {
          delete next[key];
        } else {
          next[key] = value;
        }
      }
      return { runtimeVariables: next };
    });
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
   * Clone an environment with a new name and different color
   */
  cloneEnvironment: async (projectPath, envName) => {
    const { environments } = get();
    const source = environments.find((e) => e.name === envName);
    if (!source || !projectPath) return { success: false, error: 'Environment not found' };

    const usedColors = environments.map((e) => e.color).filter(Boolean);
    const newColor = getNextColor(usedColors);
    const newName = `${source.name} (copy)`;

    const cloned = {
      ...source,
      name: newName,
      color: newColor,
      variables: { ...source.variables },
    };

    try {
      const result = await api.env.saveEnvironment(projectPath, cloned);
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
