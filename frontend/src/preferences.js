export function readPreference(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`nook.v1.${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function savePreference(key, value) {
  try {
    localStorage.setItem(`nook.v1.${key}`, JSON.stringify(value));
  } catch {
    // The current session still works if browser storage is unavailable.
  }
}

