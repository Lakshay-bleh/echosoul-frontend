/**
 * Safe access to Web Storage — avoids SSR and broken Node localStorage polyfills
 * (e.g. NODE_OPTIONS --localstorage-file with an invalid path).
 */

function isUsableStorage(s: unknown): s is Storage {
  if (
    typeof s !== "object" ||
    s === null ||
    typeof (s as Storage).getItem !== "function" ||
    typeof (s as Storage).setItem !== "function" ||
    typeof (s as Storage).removeItem !== "function"
  ) {
    return false;
  }
  try {
    const st = s as Storage;
    const k = "__emotion_storage_probe__";
    const prev = st.getItem(k);
    st.setItem(k, "1");
    st.removeItem(k);
    if (prev !== null) st.setItem(k, prev);
    return true;
  } catch {
    return false;
  }
}

export function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    const s = globalThis.sessionStorage;
    return isUsableStorage(s) ? s : null;
  } catch {
    return null;
  }
}

export function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    const s = globalThis.localStorage;
    return isUsableStorage(s) ? s : null;
  } catch {
    return null;
  }
}
