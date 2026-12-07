const PREFIX = 'drp';
const VERSION = 2;

function storageKey(name) {
  return `${PREFIX}:${name}:v${VERSION}`;
}

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function load(name, fallback) {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey(name));
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(name, value) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(storageKey(name), JSON.stringify(value));
  } catch {
    return;
  }
}

export function remove(name) {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(storageKey(name));
  } catch {
    return;
  }
}

export function clearAll() {
  if (!isBrowser()) return;
  try {
    const prefix = `${PREFIX}:`;
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    return;
  }
}

export function exportAll() {
  if (!isBrowser()) return null;
  try {
    const prefix = `${PREFIX}:`;
    const data = {};
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) data[key] = JSON.parse(raw);
      });
    return {
      app: 'drp-ascensores',
      exportedAt: new Date().toISOString(),
      version: VERSION,
      data,
    };
  } catch {
    return null;
  }
}

export function importAll(payload) {
  if (!isBrowser()) return false;
  try {
    const data = payload?.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    const prefix = `${PREFIX}:`;
    clearAll();
    Object.entries(data).forEach(([key, value]) => {
      if (typeof key === 'string' && key.startsWith(prefix)) {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    });
    return true;
  } catch {
    return false;
  }
}
