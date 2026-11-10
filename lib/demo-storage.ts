const PREFIX = "cubicle-demo:";

export function readDemoValue<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(`${PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeDemoValue<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("cubicle-demo-sync", { detail: key }));
  } catch { /* demo persistence is best-effort */ }
}

export function clearDemoData() {
  if (typeof window === "undefined") return;
  Object.keys(window.localStorage).filter((key) => key.startsWith(PREFIX)).forEach((key) => window.localStorage.removeItem(key));
}
