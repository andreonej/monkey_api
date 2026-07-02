function tokenizeCurl(input) {
  const tokens = [];
  let current = '';
  let quote = null;
  let escaped = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];

    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }

    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (quote) {
      if (char === quote) {
        quote = null;
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += char;
  }

  if (escaped) current += '\\';
  if (current) tokens.push(current);
  return tokens;
}

function readOptionValue(tokens, index) {
  const token = tokens[index];
  const equalsIndex = token.indexOf('=');
  if (equalsIndex !== -1) {
    return { value: token.slice(equalsIndex + 1), nextIndex: index };
  }
  return { value: tokens[index + 1], nextIndex: index + 1 };
}

function parseHeader(headerValue) {
  const separator = headerValue.indexOf(':');
  if (separator === -1) return null;
  const key = headerValue.slice(0, separator).trim();
  const value = headerValue.slice(separator + 1).trim();
  if (!key) return null;
  return { key, value };
}

function inferName(url) {
  try {
    const parsed = new URL(url);
    const lastPath = parsed.pathname.split('/').filter(Boolean).pop();
    return lastPath || parsed.hostname || 'Imported cURL';
  } catch {
    return 'Imported cURL';
  }
}

function splitUrl(url) {
  const query = {};
  try {
    const parsed = new URL(url);
    parsed.searchParams.forEach((value, key) => {
      query[key] = value;
    });
  } catch {
    // Keep invalid or variable-based URLs as-is.
  }
  return { url, query };
}

function detectBody(headers, dataParts, warnings) {
  if (dataParts.length === 0) {
    return { type: 'none', content: '' };
  }

  const content = dataParts.join('&');
  const contentTypeKey = Object.keys(headers).find((key) => key.toLowerCase() === 'content-type');
  const contentType = contentTypeKey ? headers[contentTypeKey].toLowerCase() : '';

  if (contentType.includes('application/json')) {
    return { type: 'json', content };
  }

  if (content.trim().startsWith('{') || content.trim().startsWith('[')) {
    return { type: 'json', content };
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    return { type: 'urlencoded', content };
  }

  warnings.push('Body imported as raw text. Review Content-Type if needed.');
  return { type: 'raw', content };
}

function parseCurl(input) {
  const tokens = tokenizeCurl(String(input || '').replace(/`/g, ''));
  const warnings = [];
  const headers = {};
  const dataParts = [];
  let method = null;
  let url = '';
  let auth = { type: 'none' };

  if (tokens[0]?.toLowerCase() === 'curl') {
    tokens.shift();
  }

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];

    if (token === '-X' || token === '--request' || token.startsWith('--request=')) {
      const read = readOptionValue(tokens, i);
      method = read.value?.toUpperCase();
      i = read.nextIndex;
      continue;
    }

    if (token === '-H' || token === '--header' || token.startsWith('--header=')) {
      const read = readOptionValue(tokens, i);
      const parsed = parseHeader(read.value || '');
      if (parsed) {
        headers[parsed.key] = parsed.value;
      } else {
        warnings.push(`Header ignored: ${read.value}`);
      }
      i = read.nextIndex;
      continue;
    }

    if (
      token === '-d' ||
      token === '--data' ||
      token === '--data-raw' ||
      token === '--data-binary' ||
      token === '--json' ||
      token.startsWith('--data=') ||
      token.startsWith('--data-raw=') ||
      token.startsWith('--data-binary=') ||
      token.startsWith('--json=')
    ) {
      const read = readOptionValue(tokens, i);
      dataParts.push(read.value || '');
      if (token === '--json' || token.startsWith('--json=')) {
        headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      }
      i = read.nextIndex;
      continue;
    }

    if (token === '-u' || token === '--user' || token.startsWith('--user=')) {
      const read = readOptionValue(tokens, i);
      const [username, ...passwordParts] = String(read.value || '').split(':');
      auth = {
        type: 'basic',
        username,
        password: passwordParts.join(':'),
      };
      i = read.nextIndex;
      continue;
    }

    if (token.startsWith('-')) {
      warnings.push(`Option not imported: ${token}`);
      continue;
    }

    if (!url) {
      url = token;
    }
  }

  if (!url) {
    throw new Error('No URL found in cURL command');
  }

  if (!method) {
    method = dataParts.length > 0 ? 'POST' : 'GET';
  }

  const split = splitUrl(url);

  return {
    name: inferName(url),
    description: 'Imported from cURL',
    method,
    url: split.url,
    headers,
    query: split.query,
    pathParams: {},
    auth,
    body: detectBody(headers, dataParts, warnings),
    scripts: { preRequest: '', postResponse: '' },
    tests: '',
    source: {
      type: 'curl',
      name: 'cURL',
      warnings,
    },
  };
}

module.exports = {
  parseCurl,
};
