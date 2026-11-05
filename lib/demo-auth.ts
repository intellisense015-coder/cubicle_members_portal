export const DEMO_AUTH_KEY = "cubicle-demo-auth";
export const DEMO_ADMIN_AUTH_KEY = "cubicle-demo-admin-auth";
const DEMO_AUTH_COOKIE = "cubicle-demo-session";
const DEMO_ADMIN_AUTH_COOKIE = "cubicle-demo-admin-session";

export function hasDemoSession() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(DEMO_AUTH_KEY) === "1" || window.sessionStorage.getItem(DEMO_AUTH_KEY) === "1" || document.cookie.split("; ").some((cookie) => cookie === `${DEMO_AUTH_COOKIE}=1`);
}

export function setDemoSession(remember: boolean) {
  if (typeof window === "undefined") return;
  const storage = remember ? window.localStorage : window.sessionStorage;
  storage.setItem(DEMO_AUTH_KEY, "1");
  (remember ? window.sessionStorage : window.localStorage).removeItem(DEMO_AUTH_KEY);
  document.cookie = `${DEMO_AUTH_COOKIE}=1; Path=/; SameSite=Lax${remember ? "; Max-Age=2592000" : ""}`;
}

export function clearDemoSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(DEMO_AUTH_KEY);
  window.sessionStorage.removeItem(DEMO_AUTH_KEY);
  document.cookie = `${DEMO_AUTH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function setDemoAdminSession(remember: boolean) {
  if (typeof window === "undefined") return;
  const storage = remember ? window.localStorage : window.sessionStorage;
  storage.setItem(DEMO_ADMIN_AUTH_KEY, "1");
  (remember ? window.sessionStorage : window.localStorage).removeItem(DEMO_ADMIN_AUTH_KEY);
  document.cookie = `${DEMO_ADMIN_AUTH_COOKIE}=1; Path=/; SameSite=Lax${remember ? "; Max-Age=2592000" : ""}`;
}

export function clearDemoAdminSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(DEMO_ADMIN_AUTH_KEY);
  window.sessionStorage.removeItem(DEMO_ADMIN_AUTH_KEY);
  document.cookie = `${DEMO_ADMIN_AUTH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
