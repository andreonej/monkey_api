function cloneRequest(original, newName) {
  const cloned = JSON.parse(JSON.stringify(original));
  const now = new Date().toISOString();

  cloned.meta = {
    ...(cloned.meta || {}),
    name: newName || `${cloned.meta?.name || 'Request'} Copy`,
    created: now,
    updated: now,
  };

  cloned.import = {
    source: 'clone',
    sourceName: original.meta?.name || '',
    importedAt: now,
    warnings: [],
  };

  return cloned;
}

module.exports = {
  cloneRequest,
};
