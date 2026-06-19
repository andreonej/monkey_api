const fs = require('fs');

function parseInsomnia(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const exportData = JSON.parse(content);

  if (!exportData.resources || !Array.isArray(exportData.resources)) {
    throw new Error('Invalid Insomnia format: Missing resources array');
  }

  const resources = exportData.resources;
  const workspaces = resources.filter(r => r._type === 'workspace');
  const requestGroups = resources.filter(r => r._type === 'request_group');
  const requests = resources.filter(r => r._type === 'request');

  const workspaceName = workspaces[0]?.name || 'Insomnia Import';
  const importedRequests = [];

  // Build folder hierarchy
  function buildFolderPath(parentId) {
    let path = [];
    let currentId = parentId;
    while (currentId) {
      const parentGroup = requestGroups.find(g => g._id === currentId);
      if (parentGroup) {
        path.unshift(parentGroup.name);
        currentId = parentGroup.parentId;
      } else {
        break; // Reached workspace or unresolvable parent
      }
    }
    return path;
  }

  for (const req of requests) {
    const folderPath = buildFolderPath(req.parentId);
    importedRequests.push(parseInsomniaRequest(req, folderPath, workspaceName));
  }

  return importedRequests;
}

function parseInsomniaRequest(req, folderPath, workspaceName) {
  const warnings = [];

  const parsed = {
    name: req.name || 'Untitled Request',
    folderPath,
    method: req.method || 'GET',
    url: req.url || '',
    headers: {},
    query: {},
    pathParams: {},
    auth: { type: 'none' },
    body: { type: 'none', content: '' },
    scripts: { preRequest: '', postResponse: '' },
    tests: '',
    source: {
      type: 'insomnia',
      name: workspaceName,
      warnings
    }
  };

  // Headers
  if (Array.isArray(req.headers)) {
    for (const h of req.headers) {
      if (!h.disabled && h.name) {
        parsed.headers[h.name] = h.value || '';
      }
    }
  }

  // URL Parameters
  if (Array.isArray(req.parameters)) {
    for (const p of req.parameters) {
      if (!p.disabled && p.name) {
        parsed.query[p.name] = p.value || '';
      }
    }
  }

  // Auth
  if (req.authentication && Object.keys(req.authentication).length > 0) {
    const authType = req.authentication.type;
    if (authType === 'basic') {
      parsed.auth = {
        type: 'basic',
        username: req.authentication.username || '',
        password: req.authentication.password || ''
      };
    } else if (authType === 'bearer') {
      parsed.auth = {
        type: 'bearer',
        token: req.authentication.token || ''
      };
    } else if (authType) {
      warnings.push(`Authentication type '${authType}' is not natively supported.`);
    }
  }

  // Body
  if (req.body && req.body.mimeType) {
    const mime = req.body.mimeType;
    if (mime === 'application/json' || mime === 'application/xml' || mime === 'text/plain') {
      parsed.body.type = mime === 'application/json' ? 'json' : 'raw';
      parsed.body.content = req.body.text || '';
    } else if (mime === 'application/x-www-form-urlencoded') {
      parsed.body.type = 'x-www-form-urlencoded';
      if (Array.isArray(req.body.params)) {
        parsed.body.content = req.body.params
          .filter(p => !p.disabled)
          .map(p => `${encodeURIComponent(p.name)}=${encodeURIComponent(p.value || '')}`)
          .join('&');
      }
    } else if (mime === 'multipart/form-data') {
      parsed.body.type = 'multipart/form-data';
      warnings.push(`Form-data body detected. Conversion might be incomplete.`);
    } else {
      parsed.body.type = 'raw';
      parsed.body.content = req.body.text || '';
      warnings.push(`Body type '${mime}' imported as raw text.`);
    }
  }

  return parsed;
}

module.exports = {
  parseInsomnia
};
