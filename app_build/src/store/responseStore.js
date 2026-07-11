import { create } from 'zustand';
import useWorkspaceStore from './workspaceStore';

/**
 * Response Store — Manages HTTP response state, loading, and history
 */

const api = window.monkeyApi;

function stableStringify(value, seen = new WeakSet()) {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'undefined') return 'undefined';
  if (t === 'number' || t === 'boolean') return String(value);
  if (t === 'string') return JSON.stringify(value);
  if (t === 'bigint') return `"${value.toString()}n"`;
  if (t === 'symbol') return `"${value.toString()}"`;
  if (t === 'function') return '"[Function]"';

  if (seen.has(value)) return '"[Circular]"';
  seen.add(value);

  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v, seen)).join(',')}]`;
  }

  if (value instanceof Date) {
    return `"${value.toISOString()}"`;
  }

  const keys = Object.keys(value).sort();
  const entries = keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k], seen)}`);
  return `{${entries.join(',')}}`;
}

function valuesEqual(a, b) {
  if (Object.is(a, b)) return true;
  const ta = typeof a;
  const tb = typeof b;
  if ((a === null && b !== null) || (a !== null && b === null)) return false;
  if (ta !== tb) return false;
  if (ta !== 'object') return false;
  return stableStringify(a) === stableStringify(b);
}

function diffVariables(beforeVars, afterVars) {
  const before = beforeVars || {};
  const after = afterVars || {};
  const updates = {};

  for (const [key, value] of Object.entries(after)) {
    if (!Object.prototype.hasOwnProperty.call(before, key) || !valuesEqual(before[key], value)) {
      updates[key] = value;
    }
  }

  return updates;
}

import useRequestStore from './requestStore';

const useResponseStore = create((set, get) => ({
  // ── State ──
  response: null,
  error: null,
  isLoading: false,
  activeResponseTab: 'body', // 'body' | 'headers' | 'tests' | 'console' | 'history'
  testResults: [],
  consoleLogs: [],
  history: [], // Last N responses
  historyByRequest: {}, // { [requestId]: Array<ResponseHistoryItem> }

  // ── Actions ──

  /**
   * Send an HTTP request with full script lifecycle
   */
  sendRequest: async (requestData, variables = {}) => {
    set({ isLoading: true, error: null, response: null, testResults: [], consoleLogs: [] });

    let baseVars;
    try {
      baseVars = structuredClone(variables);
    } catch {
      try {
        baseVars = JSON.parse(JSON.stringify(variables));
      } catch {
        baseVars = { ...(variables || {}) };
      }
    }

    let currentVars = { ...variables };
    let currentRequest = { ...requestData.request };
    const allLogs = [];

    const activeProject = useWorkspaceStore.getState().activeProject;

    try {
      // 1a. Run project-level pre-request script
      if (activeProject?.scripts?.preRequest) {
        const projPreResult = await api.script.runPreRequest(
          activeProject.scripts.preRequest,
          currentRequest,
          currentVars
        );

        if (projPreResult.success && projPreResult.data) {
          currentRequest = projPreResult.data.request || currentRequest;
          currentVars = { ...currentVars, ...projPreResult.data.variables };
          if (projPreResult.data.logs) allLogs.push(...projPreResult.data.logs);
        } else if (!projPreResult.success) {
          allLogs.push({ type: 'error', args: [`Project Pre-request script error: ${projPreResult.error}`] });
        }
      }

      // 1b. Run request-level pre-request script
      if (requestData.scripts?.preRequest) {
        const preResult = await api.script.runPreRequest(
          requestData.scripts.preRequest,
          currentRequest,
          currentVars
        );

        if (preResult.success && preResult.data) {
          currentRequest = preResult.data.request || currentRequest;
          currentVars = { ...currentVars, ...preResult.data.variables };
          if (preResult.data.logs) allLogs.push(...preResult.data.logs);
        } else if (!preResult.success) {
          allLogs.push({ type: 'error', args: [`Pre-request script error: ${preResult.error}`] });
        }
      }

      // 2. Send the HTTP request
      const httpResult = await api.http.send(currentRequest, currentVars);

      if (httpResult.success) {
        const response = httpResult.data;

        // 3a. Run request-level post-response script
        let testResults = [];
        if (requestData.scripts?.postResponse) {
          const postResult = await api.script.runPostResponse(
            requestData.scripts.postResponse,
            response,
            currentRequest,
            currentVars
          );

          if (postResult.success && postResult.data) {
            currentVars = { ...currentVars, ...postResult.data.variables };
            testResults = postResult.data.testResults || [];
            if (postResult.data.logs) allLogs.push(...postResult.data.logs);
          } else if (!postResult.success) {
            allLogs.push({ type: 'error', args: [`Post-response script error: ${postResult.error}`] });
          }
        }

        // 3b. Run project-level post-response script
        if (activeProject?.scripts?.postResponse) {
          const projPostResult = await api.script.runPostResponse(
            activeProject.scripts.postResponse,
            response,
            currentRequest,
            currentVars
          );

          if (projPostResult.success && projPostResult.data) {
            currentVars = { ...currentVars, ...projPostResult.data.variables };
            testResults = [...testResults, ...(projPostResult.data.testResults || [])];
            if (projPostResult.data.logs) allLogs.push(...projPostResult.data.logs);
          } else if (!projPostResult.success) {
            allLogs.push({ type: 'error', args: [`Project Post-response script error: ${projPostResult.error}`] });
          }
        }

        // 4. Run test script
        if (requestData.tests) {
          const testResult = await api.script.runPostResponse(
            requestData.tests,
            response,
            currentRequest,
            currentVars
          );

          if (testResult.success && testResult.data) {
            testResults = [...testResults, ...(testResult.data.testResults || [])];
            if (testResult.data.logs) allLogs.push(...testResult.data.logs);
          }
        }

        // Add to history
        const activeTabId = useRequestStore.getState().activeTabId;
        const historyEntry = {
          id: Date.now(),
          method: currentRequest.method,
          url: currentRequest.url,
          status: response.status,
          time: response.time,
          timestamp: new Date().toISOString(),
          response,
          testResults,
          consoleLogs: allLogs,
        };

        set((state) => {
          const currentReqHistory = state.historyByRequest[activeTabId] || [];
          const updatedReqHistory = [historyEntry, ...currentReqHistory].slice(0, 10);
          return {
            response,
            isLoading: false,
            testResults,
            consoleLogs: allLogs,
            history: [historyEntry, ...state.history].slice(0, 50),
            historyByRequest: {
              ...state.historyByRequest,
              [activeTabId]: updatedReqHistory
            }
          };
        });

        // Return updated variables for the environment store
        return { success: true, variables: diffVariables(baseVars, currentVars) };
      } else {
        set({
          error: httpResult.error,
          isLoading: false,
          consoleLogs: allLogs,
        });
        return { success: false };
      }
    } catch (error) {
      set({
        error: { message: error.message, code: 'EXECUTION_ERROR' },
        isLoading: false,
        consoleLogs: [...allLogs, { type: 'error', args: [error.message] }],
      });
      return { success: false };
    }
  },

  /**
   * Set the active response sub-tab
   */
  setResponseTab: (tab) => set({ activeResponseTab: tab }),

  /**
   * Clear the current response
   */
  clearResponse: () => set({ response: null, error: null, testResults: [], consoleLogs: [] }),

  /**
   * Clear history
   */
  clearHistory: () => set({ history: [], historyByRequest: {} }),

  /**
   * Restore response from a historical entry
   */
  restoreResponseFromHistory: (historyEntry) => set({
    response: historyEntry.response,
    error: null,
    testResults: historyEntry.testResults || [],
    consoleLogs: historyEntry.consoleLogs || []
  }),
}));

export default useResponseStore;
