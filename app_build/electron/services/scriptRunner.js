const vm = require('vm');
const httpEngine = require('./httpEngine');

/**
 * ScriptRunner — Executes pre-request and post-response scripts
 * in a sandboxed environment (Node.js vm module).
 *
 * Exposes the `monkey` object for variable management and
 * `req`/`res` objects for request/response manipulation.
 */

/**
 * Create the sandbox context with the `monkey` utility object
 */
function createSandbox(variables = {}) {
  const runtimeVars = { ...variables };
  const envVarUpdates = {};
  const logs = [];

  const monkey = {
    /**
     * Get a runtime variable
     */
    getVar: (key) => runtimeVars[key],

    /**
     * Set a runtime variable (ephemeral, lives in memory)
     */
    setVar: (key, value) => {
      runtimeVars[key] = value;
    },

    /**
     * Get an environment variable
     */
    getEnvVar: (key) => runtimeVars[key],

    /**
     * Set an environment variable (will be persisted to env file)
     */
    setEnvVar: (key, value) => {
      runtimeVars[key] = value;
      envVarUpdates[key] = value;
    },

    /**
     * Send an HTTP request asynchronously
     */
    sendRequest: async (options) => {
      const reqConfig = {
        method: options.method || 'GET',
        url: options.url || '',
        headers: options.headers || {},
        body: options.body ? { type: 'json', content: typeof options.body === 'string' ? options.body : JSON.stringify(options.body) } : { type: 'none' },
        auth: { type: 'none' },
      };
      const result = await httpEngine.sendRequest(reqConfig, runtimeVars);
      if (result.success) {
        return result.data;
      } else {
        throw new Error(result.error?.message || 'Request failed');
      }
    },
  };

  const console = {
    log: (...args) => logs.push({ type: 'log', args: args.map(String) }),
    error: (...args) => logs.push({ type: 'error', args: args.map(String) }),
    warn: (...args) => logs.push({ type: 'warn', args: args.map(String) }),
    info: (...args) => logs.push({ type: 'info', args: args.map(String) }),
  };

  return { monkey, console, runtimeVars, envVarUpdates, logs };
}

/**
 * Run a pre-request script
 * Can modify the request object before sending
 *
 * @param {string} script - JavaScript code to execute
 * @param {Object} request - The request object (mutable)
 * @param {Object} variables - Current variables
 * @returns {Object} Modified request, updated variables, logs
 */
async function runPreRequest(script, request, variables = {}) {
  if (!script || script.trim() === '') {
    return {
      success: true,
      data: { request, variables, envVarUpdates: {}, logs: [] },
    };
  }

  try {
    const { monkey, console: consoleMock, runtimeVars, envVarUpdates, logs } = createSandbox(variables);

    // Create a mutable request proxy
    const req = {
      method: request.method,
      url: request.url,
      headers: { ...(request.headers || {}) },
      body: request.body,
      getHeader: (key) => request.headers?.[key],
      setHeader: (key, value) => {
        if (!req.headers) req.headers = {};
        req.headers[key] = value;
      },
      setBody: (body) => {
        req.body = body;
      },
      setUrl: (url) => {
        req.url = url;
      },
    };

    const sandbox = {
      monkey,
      req,
      console: consoleMock,
      Date,
      Math,
      JSON,
      parseInt,
      parseFloat,
      encodeURIComponent,
      decodeURIComponent,
      btoa: (str) => Buffer.from(str).toString('base64'),
      atob: (str) => Buffer.from(str, 'base64').toString(),
    };

    const context = vm.createContext(sandbox);
    const wrappedScript = `(async () => {\n${script}\n})()`;
    const resultPromise = vm.runInContext(wrappedScript, context, { timeout: 5000 });

    if (resultPromise instanceof Promise) {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Script execution timed out (5s limit)')), 5000)
      );
      await Promise.race([resultPromise, timeoutPromise]);
    }

    // Merge back request modifications
    const modifiedRequest = {
      ...request,
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: req.body,
    };

    return {
      success: true,
      data: {
        request: modifiedRequest,
        variables: runtimeVars,
        envVarUpdates,
        logs,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      data: { request, variables, envVarUpdates: {}, logs: [] },
    };
  }
}

/**
 * Run a post-response script
 * Can extract data from response and store in variables
 *
 * @param {string} script - JavaScript code to execute
 * @param {Object} response - The response object (readonly)
 * @param {Object} request - The original request object
 * @param {Object} variables - Current variables
 * @returns {Object} Updated variables, test results, logs
 */
async function runPostResponse(script, response, request, variables = {}) {
  if (!script || script.trim() === '') {
    return {
      success: true,
      data: { variables, envVarUpdates: {}, logs: [], testResults: [] },
    };
  }

  try {
    const { monkey, console: consoleMock, runtimeVars, envVarUpdates, logs } = createSandbox(variables);

    // Create readonly response object
    const res = {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers || {},
      body: response.body,
      time: response.time,
      size: response.size,
    };

    // Create readonly request reference
    const req = {
      method: request.method,
      url: request.url,
      headers: request.headers || {},
    };

    // Simple test framework
    const testResults = [];
    const test = (name, fn) => {
      try {
        fn();
        testResults.push({ name, passed: true });
      } catch (err) {
        testResults.push({ name, passed: false, error: err.message });
      }
    };

    const expect = (value) => ({
      toBe: (expected) => {
        if (value !== expected) throw new Error(`Expected ${JSON.stringify(expected)} but got ${JSON.stringify(value)}`);
      },
      toEqual: (expected) => {
        if (JSON.stringify(value) !== JSON.stringify(expected)) {
          throw new Error(`Expected ${JSON.stringify(expected)} but got ${JSON.stringify(value)}`);
        }
      },
      toBeDefined: () => {
        if (value === undefined) throw new Error('Expected value to be defined');
      },
      toBeUndefined: () => {
        if (value !== undefined) throw new Error(`Expected undefined but got ${JSON.stringify(value)}`);
      },
      toBeTruthy: () => {
        if (!value) throw new Error(`Expected truthy value but got ${JSON.stringify(value)}`);
      },
      toBeFalsy: () => {
        if (value) throw new Error(`Expected falsy value but got ${JSON.stringify(value)}`);
      },
      toContain: (item) => {
        if (typeof value === 'string' && !value.includes(item)) {
          throw new Error(`Expected "${value}" to contain "${item}"`);
        }
        if (Array.isArray(value) && !value.includes(item)) {
          throw new Error(`Expected array to contain ${JSON.stringify(item)}`);
        }
      },
      toBeGreaterThan: (n) => {
        if (value <= n) throw new Error(`Expected ${value} to be greater than ${n}`);
      },
      toBeLessThan: (n) => {
        if (value >= n) throw new Error(`Expected ${value} to be less than ${n}`);
      },
    });

    const sandbox = {
      monkey,
      req,
      res,
      test,
      expect,
      console: consoleMock,
      Date,
      Math,
      JSON,
      parseInt,
      parseFloat,
      encodeURIComponent,
      decodeURIComponent,
      btoa: (str) => Buffer.from(str).toString('base64'),
      atob: (str) => Buffer.from(str, 'base64').toString(),
    };

    const context = vm.createContext(sandbox);
    const wrappedScript = `(async () => {\n${script}\n})()`;
    const resultPromise = vm.runInContext(wrappedScript, context, { timeout: 5000 });

    if (resultPromise instanceof Promise) {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Script execution timed out (5s limit)')), 5000)
      );
      await Promise.race([resultPromise, timeoutPromise]);
    }

    return {
      success: true,
      data: {
        variables: runtimeVars,
        envVarUpdates,
        logs,
        testResults,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      data: { variables, envVarUpdates: {}, logs: [], testResults: [] },
    };
  }
}

module.exports = {
  runPreRequest,
  runPostResponse,
};
