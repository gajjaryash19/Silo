// Versioned, safe localStorage helpers (Vercel React Best Practice: client-localstorage-schema)
const PREFIX = 'silo:';

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(`${PREFIX}${key}`);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Quota or private-browsing storage restrictions are non-fatal.
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(`${PREFIX}${key}`);
  } catch {
    // Non-fatal.
  }
}
