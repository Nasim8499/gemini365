// The only place the offline service worker is registered. It never registers in
// development, inside an iframe, or on Lovable preview hosts, and removes a stale one there.
const SW_PATH = "/sw.js";

function isPreviewHost(hostname: string) {
  const first = hostname.split(".")[0] ?? "";
  const lovableDomain = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((d) => hostname.endsWith(d));
  if (lovableDomain && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return true;
  if (lovableDomain && /^project--.+-dev$/.test(first)) return true;
  return ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
    (d) => hostname === d || hostname.endsWith(`.${d}`),
  );
}

async function unregisterAppWorkers() {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === SW_PATH))
      .map((r) => r.unregister()),
  );
}

export async function registerOfflineShell() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const hostname = window.location.hostname.toLowerCase();
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  const refused =
    !import.meta.env.PROD || framed || isPreviewHost(hostname) || new URLSearchParams(window.location.search).get("sw") === "off";
  try {
    if (refused) {
      await unregisterAppWorkers();
      return;
    }
    const registration = await navigator.serviceWorker.register(SW_PATH);
    // Keep the current page available offline even on the first visit.
    try {
      const cache = await caches.open(`workbox-runtime-${registration.scope}`);
      if (!(await cache.match(window.location.pathname))) await cache.add(window.location.pathname);
    } catch { /* offline cache warm-up is best effort */ }
  } catch (error) {
    console.warn("Offline shell registration failed", error);
  }
}
