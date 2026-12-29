let csrfToken = '';

export function setCsrfToken(token) {
  if (token) {
    csrfToken = token;
  }
}

export function getCsrfToken() {
  return csrfToken;
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    isFormData = false,
    headers = {},
  } = options;

  const finalHeaders = { ...headers };
  if (method !== 'GET' && csrfToken) {
    finalHeaders['X-CSRF-Token'] = csrfToken;
  }

  let finalBody = body;
  if (body && !isFormData && !(body instanceof FormData) && typeof body === 'object') {
    finalHeaders['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }

  const res = await fetch(path, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: finalBody,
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

  return data;
}

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  postForm: (path, formData) => apiRequest(path, { method: 'POST', body: formData, isFormData: true }),
  del: (path, body) => apiRequest(path, { method: 'DELETE', body }),
};
