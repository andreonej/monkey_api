const fs = require('fs');
const path = require('path');

function parseBruno(filePathOrDir) {
  const importedRequests = [];
  const stat = fs.statSync(filePathOrDir);

  function processFile(filePath, basePath) {
    if (!filePath.endsWith('.bru')) return;
    
    const content = fs.readFileSync(filePath, 'utf-8');
    // Calculate folder path relative to base directory
    const relativeDir = path.dirname(path.relative(basePath, filePath));
    const folderPath = relativeDir && relativeDir !== '.' ? relativeDir.split(path.sep) : [];
    
    try {
      const req = parseBruContent(content, folderPath);
      if (req) importedRequests.push(req);
    } catch (e) {
      console.error(`Failed to parse Bruno file: ${filePath}`, e);
    }
  }

  function traverseDirectory(dirPath, basePath) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        traverseDirectory(fullPath, basePath);
      } else {
        processFile(fullPath, basePath);
      }
    }
  }

  if (stat.isDirectory()) {
    traverseDirectory(filePathOrDir, filePathOrDir);
  } else {
    processFile(filePathOrDir, path.dirname(filePathOrDir));
  }

  return importedRequests;
}

function parseBruContent(content, folderPath) {
  const lines = content.split('\n');
  const parsed = {
    name: 'Untitled Request',
    folderPath,
    method: 'GET',
    url: '',
    headers: {},
    query: {},
    pathParams: {},
    auth: { type: 'none' },
    body: { type: 'none', content: '' },
    scripts: { preRequest: '', postResponse: '' },
    tests: '',
    source: { type: 'bruno', name: 'Bruno Import', warnings: [] }
  };

  let currentBlock = null;
  let blockContent = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check for block start (e.g. "meta {", "get {", "headers {", "body:json {")
    const blockMatch = line.match(/^([a-zA-Z0-9_:-]+)\s*\{/);
    if (blockMatch) {
      currentBlock = blockMatch[1];
      blockContent = [];
      
      // If it's an HTTP method block
      if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(currentBlock)) {
        parsed.method = currentBlock.toUpperCase();
      }
      continue;
    }

    if (line.trim() === '}' && currentBlock) {
      processBlock(currentBlock, blockContent, parsed);
      currentBlock = null;
      continue;
    }

    if (currentBlock) {
      blockContent.push(line);
    }
  }

  return parsed;
}

function processBlock(blockName, lines, parsed) {
  if (blockName === 'meta') {
    for (const line of lines) {
      const match = line.match(/^\s*name:\s*(.+)$/);
      if (match) parsed.name = match[1].trim();
    }
  } else if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(blockName)) {
    for (const line of lines) {
      const urlMatch = line.match(/^\s*url:\s*(.+)$/);
      if (urlMatch) parsed.url = urlMatch[1].trim();
      
      const authMatch = line.match(/^\s*auth:\s*(.+)$/);
      if (authMatch && authMatch[1].trim() !== 'none') {
        parsed.source.warnings.push(`Bruno auth block detected but needs manual mapping.`);
      }
    }
  } else if (blockName === 'headers') {
    for (const line of lines) {
      const match = line.match(/^\s*([A-Za-z0-9_-]+):\s*(.+)$/);
      if (match) parsed.headers[match[1]] = match[2].trim();
    }
  } else if (blockName === 'query') {
    for (const line of lines) {
      const match = line.match(/^\s*(.+?):\s*(.+)$/);
      if (match) parsed.query[match[1].trim()] = match[2].trim();
    }
  } else if (blockName.startsWith('body:')) {
    const bodyType = blockName.split(':')[1];
    if (bodyType === 'json') {
      parsed.body.type = 'json';
      parsed.body.content = lines.join('\n');
    } else if (bodyType === 'text') {
      parsed.body.type = 'raw';
      parsed.body.content = lines.join('\n');
    } else {
      parsed.body.type = 'raw';
      parsed.body.content = lines.join('\n');
      parsed.source.warnings.push(`Bruno body type '${bodyType}' imported as raw text.`);
    }
  } else if (blockName === 'script:pre-request') {
    parsed.scripts.preRequest = lines.join('\n');
  } else if (blockName === 'script:post-response' || blockName === 'tests') {
    parsed.tests = lines.join('\n');
  }
}

module.exports = {
  parseBruno
};
