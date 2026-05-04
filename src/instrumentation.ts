/**
 * Next.js server bootstrap: fixes 500s when NODE_OPTIONS includes an invalid
 * `--localstorage-file` path. Node then exposes globalThis.localStorage whose
 * getItem is not a function; Next/Firebase may touch storage during SSR.
 * See browser-storage.ts for the same class of issue on the client.
 */

function storageLooksBroken(s: unknown): boolean {
  if (typeof s !== "object" || s === null) return false;
  const getItem = (s as Storage).getItem;
  return typeof getItem !== "function";
}

function noopStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(String(key)) ?? null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(String(key));
    },
    setItem(key: string, value: string) {
      map.set(String(key), String(value));
    },
  } as Storage;
}

function patchWebStorageGlobals(): void {
  if (typeof window !== "undefined") return;
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      const current = (globalThis as unknown as Record<string, unknown>)[name];
      if (!storageLooksBroken(current)) continue;
      try {
        Reflect.deleteProperty(globalThis, name);
      } catch {
        /* ignore */
      }
      // Replace broken Node `--localstorage-file` shim so SSR deps get a real Storage API.
      Object.defineProperty(globalThis, name, {
        value: noopStorage(),
        configurable: true,
        writable: true,
        enumerable: true,
      });
    } catch {
      /* ignore */
    }
  }
}

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    patchWebStorageGlobals();
  }
}
