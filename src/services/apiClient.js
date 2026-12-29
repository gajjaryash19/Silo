let csrfToken = '';

// Lightweight in-flight deduplication and short-lived GET cache
// for read-mostly endpoints (categories, brands, EMI plans).
const inFlightGets = new Map();
const getCache = new Map();
const DEFAULT_CACHEABLE_PREFIXES = ['/api/categories.php', '/api/brands.php', '/api/emi.php'];
const CACHE_TTL_MS = 30_000;

export function setCsrfToken(token) {
  if (token) {
    csrfToken = token;
  }
}

export function getCsrfToken() {
  return csrfToken;
}

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    getCache.clear();
    return;
  }
  for (const key of getCache.keys()) {
    if (key.startsWith(prefix)) {
      getCache.delete(key);
    }
  }
}

function isCacheableGet(path, cache) {
  if (cache === false) return false;
  if (cache === true) return true;
  return DEFAULT_CACHEABLE_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    isFormData = false,
    headers = {},
    signal,
    cache,
    dedupe = true,
  } = options;

  const upperMethod = method.toUpperCase();

  if (upperMethod === 'GET' && !signal) {
    if (isCacheableGet(path, cache)) {
      const cached = getCache.get(path);
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        return cached.data;
      }
    }
    if (dedupe && inFlightGets.has(path)) {
      return inFlightGets.get(path);
    }
  }

  const finalHeaders = { ...headers };
  if (upperMethod !== 'GET' && csrfToken) {
    finalHeaders['X-CSRF-Token'] = csrfToken;
  }

  let finalBody = body;
  if (body && !isFormData && !(body instanceof FormData) && typeof body === 'object') {
    finalHeaders['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }

  const execute = async () => {
    const res = await fetch(path, {
      method: upperMethod,
      credentials: 'include',
      headers: finalHeaders,
      body: finalBody,
      signal,
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = { success: false, message: 'Unexpected server response.' };
    }

    if (data && data.csrf_token) {
      setCsrfToken(data.csrf_token);
    }

    if (!res.ok || data?.success === false) {
      const err = new Error(data?.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    if (upperMethod !== 'GET') {
      invalidateApiCache();
    } else if (!signal && isCacheableGet(path, cache)) {
      getCache.set(path, { ts: Date.now(), data });
    }

    return data;
  };

  if (upperMethod === 'GET' && !signal && dedupe) {
    const promise = execute().finally(() => {
      inFlightGets.delete(path);
    });
    inFlightGets.set(path, promise);
    return promise;
  }

  return execute();
}

export const api = {
  get: (path, opts) => apiRequest(path, { method: 'GET', ...opts }),
  post: (path, body, opts) => apiRequest(path, { method: 'POST', body, ...opts }),
  postForm: (path, formData, opts) =>
    apiRequest(path, { method: 'POST', body: formData, isFormData: true, ...opts }),
  del: (path, body, opts) => apiRequest(path, { method: 'DELETE', body, ...opts }),
};
