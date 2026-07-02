const axios = require('axios');

/**
 * HTTP Engine — Executes HTTP requests with variable interpolation.
 * Supports all common methods, auth types, and response timing.
 */

/**
 * Interpolate {{VAR_NAME}} placeholders in a string
 */
function interpolate(str, variables = {}) {
  if (typeof str !== 'string') return str;
  return str.replace(/\{\{([^}]+)\}\}/g, (match, varName) => {
    const trimmed = varName.trim();
    return variables[trimmed] !== undefined ? variables[trimmed] : match;
  });
}

/**
 * Deep-interpolate an object (all string values)
 */
function interpolateObject(obj, variables) {
  if (!obj || typeof obj !== 'object') return obj;

  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      result[interpolate(key, variables)] = interpolate(value, variables);
    } else if (typeof value === 'object' && value !== null) {
      result[key] = interpolateObject(value, variables);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Filter out disabled items from an array schema and interpolate into an object
 */
function resolveKVArray(arr, variables) {
  if (!Array.isArray(arr)) return interpolateObject(arr, variables); // Fallback
  
  const result = {};
  for (const item of arr) {
    if (!item.disabled && item.name) {
      result[interpolate(item.name, variables)] = interpolate(item.value || '', variables);
    }
  }
  return result;
}

/**
 * Build auth headers based on the auth config
 */
function buildAuthHeaders(auth, variables) {
  if (!auth || auth.type === 'none') return {};

  switch (auth.type) {
    case 'bearer': {
      const token = interpolate(auth.token || '', variables);
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
    case 'basic': {
      const username = interpolate(auth.username || '', variables);
      const password = interpolate(auth.password || '', variables);
      const encoded = Buffer.from(`${username}:${password}`).toString('base64');
      return { Authorization: `Basic ${encoded}` };
    }
    case 'apikey': {
      const key = interpolate(auth.key || '', variables);
      const value = interpolate(auth.value || '', variables);
      const addTo = auth.addTo || 'header';
      if (addTo === 'header' && key && value) {
        return { [key]: value };
      }
      return {};
    }
    default:
      return {};
  }
}

/**
 * Build query params including apikey auth if configured
 */
function buildQueryParams(params, auth, variables) {
  const query = {};

  // Add query params
  if (params?.query) {
    const resolvedQuery = resolveKVArray(params.query, variables);
    for (const [key, value] of Object.entries(resolvedQuery)) {
      if (key) {
        query[key] = value;
      }
    }
  }

  // Add API key to query if configured
  if (auth?.type === 'apikey' && auth.addTo === 'query') {
    const key = interpolate(auth.key || '', variables);
    const value = interpolate(auth.value || '', variables);
    if (key && value) {
      query[key] = value;
    }
  }

  return query;
}

/**
 * Build request body based on type
 */
function buildBody(body, variables) {
  if (!body || body.type === 'none') return undefined;

  switch (body.type) {
    case 'json': {
      const content = interpolate(body.content || '', variables);
      try {
        return JSON.parse(content);
      } catch {
        return content;
      }
    }
    case 'text':
    case 'xml':
    case 'html':
      return interpolate(body.content || '', variables);
    case 'formdata': {
      // body.content should be an object of key-value pairs
      if (typeof body.content === 'object') {
        return interpolateObject(body.content, variables);
      }
      return body.content;
    }
    case 'form-data': {
      if (typeof body.content === 'object') {
        return interpolateObject(body.content, variables);
      }
      return body.content;
    }
    case 'urlencoded': {
      if (typeof body.content === 'object') {
        return new URLSearchParams(interpolateObject(body.content, variables)).toString();
      }
      return interpolate(body.content || '', variables);
    }
    case 'form': {
      if (typeof body.content === 'object') {
        return new URLSearchParams(interpolateObject(body.content, variables)).toString();
      }
      return interpolate(body.content || '', variables);
    }
    default:
      return body.content;
  }
}

/**
 * Get content-type header based on body type
 */
function getContentTypeForBody(body) {
  if (!body || body.type === 'none') return null;

  switch (body.type) {
    case 'json':
      return 'application/json';
    case 'xml':
      return 'application/xml';
    case 'html':
      return 'text/html';
    case 'text':
      return 'text/plain';
    case 'urlencoded':
    case 'form':
      return 'application/x-www-form-urlencoded';
    case 'formdata':
    case 'form-data':
      return 'multipart/form-data';
    default:
      return null;
  }
}

/**
 * Send an HTTP request
 * @param {Object} request - The request config from .monkey.json
 * @param {Object} variables - Merged environment + runtime variables
 * @returns {Object} Response data with timing
 */
async function sendRequest(request, variables = {}) {
  const startTime = Date.now();

  try {
    // Interpolate URL
    let url = interpolate(request.url || '', variables);

    // Replace path params in URL
    if (request.params?.path) {
      const resolvedPath = resolveKVArray(request.params.path, variables);
      for (const [key, value] of Object.entries(resolvedPath)) {
        if (key) {
          url = url.replace(`:${key}`, value);
        }
      }
    }

    // Build headers
    const authHeaders = buildAuthHeaders(request.auth, variables);
    const userHeaders = resolveKVArray(request.headers || [], variables);

    // Auto-set content-type if not already set
    const contentType = getContentTypeForBody(request.body);
    const headers = {
      ...(contentType ? { 'Content-Type': contentType } : {}),
      ...userHeaders,
      ...authHeaders,
    };

    // Build query params
    const params = buildQueryParams(request.params, request.auth, variables);

    // Build body
    const data = buildBody(request.body, variables);

    // Configure axios request
    const config = {
      method: (request.method || 'GET').toLowerCase(),
      url,
      headers,
      params: Object.keys(params).length > 0 ? params : undefined,
      data,
      timeout: 30000,
      validateStatus: () => true, // Don't throw on any status code
      maxRedirects: 5,
    };

    const response = await axios(config);
    const endTime = Date.now();

    // Build log entry
    const log = {
      request: {
        method: config.method.toUpperCase(),
        url: config.url,
        headers: config.headers,
        params,
        body: config.data,
      },
      response: {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        body: response.data,
        size: JSON.stringify(response.data || '').length,
        time: endTime - startTime,
      },
      timestamp: new Date().toISOString(),
    };
    // Emit via Electron IPC (mainWindow assumed globally)
    if (global.mainWindow && global.mainWindow.webContents) {
      global.mainWindow.webContents.send('request-response-log', log);
    }

    return {
      success: true,
      data: {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        body: response.data,
        size: JSON.stringify(response.data || '').length,
        time: endTime - startTime,
        config: {
          method: config.method.toUpperCase(),
          url: config.url,
          headers: config.headers,
        },
      },
    };
  } catch (error) {
    const endTime = Date.now();

    return {
      success: false,
      error: {
        message: error.message,
        code: error.code || 'UNKNOWN_ERROR',
        time: endTime - startTime,
      },
    };
  }
}

module.exports = {
  sendRequest,
  interpolate,
  interpolateObject,
  resolveKVArray,
  buildBody,
  getContentTypeForBody,
};
