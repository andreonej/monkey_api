const fs = require('fs');

function parsePostman(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const collection = JSON.parse(content);

  if (!collection.info || !collection.item) {
    throw new Error('Invalid Postman Collection format. Expected v2.0 or v2.1.');
  }

  const collectionName = collection.info.name || 'Postman Import';
  const importedRequests = [];

  function traverse(items, currentPath) {
    for (const item of items) {
      if (item.request) {
        // It's a request
        const req = parsePostmanRequest(item, currentPath, collectionName);
        importedRequests.push(req);
      } else if (item.item) {
        // It's a folder
        traverse(item.item, [...currentPath, item.name]);
      }
    }
  }

  traverse(collection.item, []);
  return importedRequests;
}

function parsePostmanRequest(item, folderPath, collectionName) {
  const req = item.request;
  const warnings = [];

  const parsed = {
    name: item.name || 'Untitled Request',
    folderPath,
    method: req.method || 'GET',
    url: typeof req.url === 'string' ? req.url : (req.url?.raw || ''),
    headers: {},
    query: {},
    pathParams: {},
    auth: { type: 'none' },
    body: { type: 'none', content: '' },
    scripts: {
      preRequest: '',
      postResponse: ''
    },
    tests: '',
    source: {
      type: 'postman',
      name: collectionName,
      warnings
    }
  };

  // Headers
  if (Array.isArray(req.header)) {
    for (const h of req.header) {
      if (!h.disabled) {
        parsed.headers[h.key] = h.value;
      }
    }
  }

  // URL query params
  if (req.url && Array.isArray(req.url.query)) {
    for (const q of req.url.query) {
      if (!q.disabled) {
        parsed.query[q.key] = q.value;
      }
    }
  }

  // Auth
  if (req.auth) {
    const authType = req.auth.type;
    if (authType === 'basic' && Array.isArray(req.auth.basic)) {
      const username = req.auth.basic.find(x => x.key === 'username')?.value || '';
      const password = req.auth.basic.find(x => x.key === 'password')?.value || '';
      parsed.auth = { type: 'basic', username, password };
    } else if (authType === 'bearer' && Array.isArray(req.auth.bearer)) {
      const token = req.auth.bearer.find(x => x.key === 'token')?.value || '';
      parsed.auth = { type: 'bearer', token };
    } else if (authType !== 'noauth') {
      warnings.push(`Authentication type '${authType}' is not natively supported. Included as-is if possible.`);
    }
  }

  // Body
  if (req.body) {
    const mode = req.body.mode;
    if (mode === 'raw') {
      parsed.body.type = 'raw';
      parsed.body.content = req.body.raw || '';
      
      // Auto-detect JSON
      if (req.body.options?.raw?.language === 'json') {
         // MonkeyAPI typically uses 'raw' with a Content-Type header, or 'json'
         parsed.body.type = 'json'; 
      }
    } else if (mode === 'urlencoded' && Array.isArray(req.body.urlencoded)) {
      parsed.body.type = 'x-www-form-urlencoded';
      parsed.body.content = req.body.urlencoded.filter(x => !x.disabled).map(x => `${encodeURIComponent(x.key)}=${encodeURIComponent(x.value)}`).join('&');
    } else if (mode === 'formdata') {
      parsed.body.type = 'multipart/form-data';
      warnings.push(`Form-data body detected. Conversion might be incomplete.`);
    }
  }

  // Scripts / Events
  if (Array.isArray(item.event)) {
    for (const ev of item.event) {
      if (ev.script && Array.isArray(ev.script.exec)) {
        const scriptText = ev.script.exec.join('\n');
        if (ev.listen === 'prerequest') {
          parsed.scripts.preRequest = scriptText;
          warnings.push('Pre-request script imported as text. Postman API commands like pm.* might not work natively.');
        } else if (ev.listen === 'test') {
          parsed.tests = scriptText;
          warnings.push('Test script imported as text. Postman API commands like pm.* might not work natively.');
        }
      }
    }
  }

  return parsed;
}

module.exports = {
  parsePostman
};
