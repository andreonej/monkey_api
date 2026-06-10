import { create } from 'zustand';

/**
 * Response Store — Manages HTTP response state, loading, and history
 */

const api = window.monkeyApi;

const useResponseStore = create((set, get) => ({
  // ── State ──
  response: null,
  error: null,
  isLoading: false,
  activeResponseTab: 'body', // 'body' | 'headers' | 'tests' | 'console'
  testResults: [],
  consoleLogs: [],
  history: [], // Last N responses

  // ── Actions ──

  /**
   * Send an HTTP request with full script lifecycle
   */
  sendRequest: async (requestData, variables = {}) => {
    set({ isLoading: true, error: null, response: null, testResults: [], consoleLogs: [] });

    let currentVars = { ...variables };
    let currentRequest = { ...requestData.request };
    const allLogs = [];

    try {
      // 1. Run pre-request script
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

        // 3. Run post-response script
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
        const historyEntry = {
          id: Date.now(),
          method: currentRequest.method,
          url: currentRequest.url,
          status: response.status,
          time: response.time,
          timestamp: new Date().toISOString(),
        };

        set((state) => ({
          response,
          isLoading: false,
          testResults,
          consoleLogs: allLogs,
          history: [historyEntry, ...state.history].slice(0, 50),
        }));

        // Return updated variables for the environment store
        return { success: true, variables: currentVars };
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
  clearHistory: () => set({ history: [] }),
}));

export default useResponseStore;
