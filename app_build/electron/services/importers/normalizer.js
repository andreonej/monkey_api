function migrateObjectToArray(obj) {
  if (!obj) return [];
  if (Array.isArray(obj)) return obj;
  return Object.entries(obj).map(([key, value]) => ({
    name: key,
    value: value,
    disabled: false
  }));
}

function toMonkeyRequest(input) {
  const now = new Date().toISOString();
  const warnings = input.source?.warnings || [];

  return {
    meta: {
      name: input.name || 'Imported Request',
      description: input.description || '',
      seq: 1,
      created: now,
      updated: now,
    },
    request: {
      method: (input.method || 'GET').toUpperCase(),
      url: input.url || '',
      headers: migrateObjectToArray(input.headers),
      params: {
        query: migrateObjectToArray(input.query),
        path: migrateObjectToArray(input.pathParams),
      },
      auth: input.auth || { type: 'none' },
      body: input.body || { type: 'none', content: '' },
    },
    scripts: {
      preRequest: input.scripts?.preRequest || '',
      postResponse: input.scripts?.postResponse || '',
    },
    tests: input.tests || '',
    import: {
      source: input.source?.type || 'unknown',
      sourceName: input.source?.name || input.name || '',
      importedAt: now,
      warnings,
    },
  };
}

function buildPreviewItem(monkeyRequest, targetPath, warnings = []) {
  return {
    name: monkeyRequest.meta.name,
    method: monkeyRequest.request.method,
    url: monkeyRequest.request.url,
    targetPath,
    warnings,
    request: monkeyRequest,
  };
}

module.exports = {
  toMonkeyRequest,
  buildPreviewItem,
};
