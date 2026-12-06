const PREFIX = 'drp';
const VERSION = 1;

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
