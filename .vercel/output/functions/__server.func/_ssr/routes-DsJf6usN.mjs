import { r as __toESM } from "../_runtime.mjs";
import { n as require_react, t as require_jsx_runtime } from "../_libs/react.mjs";
import { t as ClientOnly } from "../_libs/tanstack__react-router.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DsJf6usN.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SW_PATH = "/sw.js";
function isPreviewHost(hostname) {
	const first = hostname.split(".")[0] ?? "";
	const lovableDomain = [
		".lovable.app",
		".gpt-eng.com",
		".gptengineer.run"
	].some((d) => hostname.endsWith(d));
	if (lovableDomain && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return true;
	if (lovableDomain && /^project--.+-dev$/.test(first)) return true;
	return [
		"lovableproject.com",
		"lovableproject-dev.com",
		"beta.lovable.dev"
	].some((d) => hostname === d || hostname.endsWith(`.${d}`));
}
async function unregisterAppWorkers() {
	const registrations = await navigator.serviceWorker.getRegistrations();
	await Promise.all(registrations.filter((r) => [
		r.active,
		r.waiting,
		r.installing
	].some((w) => w && new URL(w.scriptURL).pathname === SW_PATH)).map((r) => r.unregister()));
}
async function registerOfflineShell() {
	if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
	const hostname = window.location.hostname.toLowerCase();
	let framed = false;
	try {
		framed = window.self !== window.top;
	} catch {
		framed = true;
	}
	const refused = framed || isPreviewHost(hostname) || new URLSearchParams(window.location.search).get("sw") === "off";
	try {
		if (refused) {
			await unregisterAppWorkers();
			return;
		}
		const registration = await navigator.serviceWorker.register(SW_PATH);
		try {
			const cache = await caches.open(`workbox-runtime-${registration.scope}`);
			if (!await cache.match(window.location.pathname)) await cache.add(window.location.pathname);
		} catch {}
	} catch (error) {
		console.warn("Offline shell registration failed", error);
	}
}
function Splash() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid h-[100dvh] w-full place-items-center bg-white",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "g-gradient-text text-[28px] font-semibold tracking-tight",
			children: "VisaHOBe"
		})
	});
}
function Index() {
	(0, import_react.useEffect)(() => {
		registerOfflineShell();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClientOnly, { fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Splash, {}) });
}
//#endregion
export { Index as component };
