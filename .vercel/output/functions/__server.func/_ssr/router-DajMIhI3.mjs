import { r as __toESM } from "../_runtime.mjs";
import { n as require_react, t as require_jsx_runtime } from "../_libs/react.mjs";
import { c as useRouter, n as Outlet } from "../_libs/@tanstack/react-router~server-MMRnQB0L~router-DajMIhI3+[...].mjs";
import { a as createFileRoute, i as lazyRouteComponent, n as HeadContent, o as createRootRouteWithContext, r as createRouter, s as Link, t as Scripts } from "../_libs/@tanstack/react-router~router-DajMIhI3+[...].mjs";
import { t as QueryClientProvider } from "../_libs/tanstack__react-query.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-DajMIhI3.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var styles_default = "/assets/styles-C3-IAY6t.css";
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message: describeThrown(error),
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
var MAX_SERIALIZED_LENGTH = 2e3;
function describeThrown(error) {
	if (error instanceof Response) return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	const { message } = error ?? {};
	if (typeof message === "string" && message.length > 0) return message;
	try {
		return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
	} catch {
		return String(error);
	}
}
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-7xl font-bold text-foreground",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Page not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "The page you're looking for doesn't exist or has been moved."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Go home"
					})
				})
			]
		})
	});
}
function ErrorComponent({ error, reset }) {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Something went wrong on our end. You can try refreshing or head back home."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
						children: "Go home"
					})]
				})
			]
		})
	});
}
var Route$8 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content"
			},
			{ title: "VisaHOBe" },
			{
				name: "description",
				content: "VisaHOBe - real-time AI workspace and document editor built for visa workflows, contracts, Drive, and forms."
			},
			{
				name: "theme-color",
				content: "#075E54"
			},
			{
				name: "mobile-web-app-capable",
				content: "yes"
			},
			{
				name: "apple-mobile-web-app-capable",
				content: "yes"
			},
			{
				name: "apple-mobile-web-app-title",
				content: "VisaHOBe"
			},
			{
				name: "apple-mobile-web-app-status-bar-style",
				content: "default"
			},
			{
				name: "format-detection",
				content: "telephone=no"
			},
			{
				property: "og:title",
				content: "VisaHOBe"
			},
			{
				property: "og:description",
				content: "VisaHOBe - real-time AI workspace and document editor built for visa workflows, contracts, Drive, and forms."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		],
		links: [
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=Inter:wght@400;500;700;800&display=swap"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/apple-touch-icon.png",
				sizes: "180x180"
			},
			{
				rel: "icon",
				href: "/favicon.ico",
				sizes: "any"
			},
			{
				rel: "icon",
				href: "/favicon.svg",
				type: "image/svg+xml"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function RootComponent() {
	const { queryClient } = Route$8.useRouteContext();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QueryClientProvider, {
		client: queryClient,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
	});
}
var $$splitComponentImporter = () => import("./routes-DsJf6usN.mjs");
var description = "VisaHOBe - real-time AI workspace and document editor built for visa workflows, contracts, Drive, and forms.";
var Route$7 = createFileRoute("/")({
	head: () => ({ meta: [
		{ title: "VisaHOBe" },
		{
			name: "description",
			content: description
		},
		{
			property: "og:title",
			content: "VisaHOBe"
		},
		{
			property: "og:description",
			content: description
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var json$2 = (body, status) => new Response(JSON.stringify(body), {
	status,
	headers: { "Content-Type": "application/json" }
});
function providers() {
	const env = process.env;
	return [
		{
			name: "arena-flash",
			upstream: "https://api.arena.ai/v1",
			key: env["ARENA_API_KEY"],
			model: "gemini-3.8-flash"
		},
		{
			name: "arena-luna",
			upstream: "https://api.arena.ai/v1",
			key: env["LMARINA_API_KEY"],
			model: "gpt-6-luna"
		},
		{
			name: "arena-luna-2",
			upstream: "https://api.arena.ai/v1",
			key: env["LMARINA_API_KEY_2"],
			model: "gpt-6-luna"
		},
		{
			name: "coarena",
			upstream: "https://coarena.ai/api/v1",
			key: env["COARENA_API_KEY"],
			model: "chatgpt luna"
		},
		{
			name: "coarena-2",
			upstream: "https://coarena.ai/api/v1",
			key: env["COARENA_API_KEY_2"],
			model: "chatgpt luna"
		}
	].filter((p) => Boolean(p.key));
}
async function chatChain(request) {
	const body = await request.json().catch(() => ({}));
	const messages = body["messages"];
	if (!Array.isArray(messages) || !messages.length) return json$2({ error: "messages are required" }, 400);
	const list = providers();
	if (!list.length) return json$2({ error: "No server AI key is configured." }, 500);
	const stream = body["stream"] !== false;
	let lastError = "";
	for (const p of list) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 22e3);
		try {
			const res = await fetch(`${p.upstream}/chat/completions`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${p.key}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({
					model: p.model,
					messages,
					stream,
					max_tokens: 4096
				}),
				signal: controller.signal
			});
			if (!res.ok) {
				lastError = `${p.name} ${res.status}`;
				continue;
			}
			return new Response(res.body, {
				status: 200,
				headers: {
					"Content-Type": res.headers.get("Content-Type") ?? "text/event-stream",
					"Cache-Control": "no-cache",
					"x-provider": p.name,
					"x-model": p.model
				}
			});
		} catch (error) {
			lastError = `${p.name} ${error instanceof Error ? error.message : "failed"}`;
		} finally {
			clearTimeout(timer);
		}
	}
	return json$2({ error: `All providers failed: ${lastError}` }, 503);
}
var Route$6 = createFileRoute("/api/chat")({ server: { handlers: {
	POST: ({ request }) => chatChain(request),
	GET: () => new Response(JSON.stringify({
		ok: true,
		hint: "POST {messages:[...]}"
	}), { headers: { "Content-Type": "application/json" } })
} } });
var json$1 = (body, status) => new Response(JSON.stringify(body), {
	status,
	headers: { "Content-Type": "application/json" }
});
var Route$5 = createFileRoute("/api/neon")({ server: { handlers: {
	GET: () => {
		const neonToken = process.env["NEON_API_KEY"];
		const databaseUrl = process.env["NEON_DATABASE_URL"];
		return json$1({
			ok: Boolean(databaseUrl || neonToken),
			mode: databaseUrl ? "postgres-url" : neonToken ? "management-api" : "unconfigured",
			message: databaseUrl || neonToken ? "Neon environment is configured on server." : "Set NEON_DATABASE_URL or NEON_API_KEY in the project secrets."
		}, 200);
	},
	POST: () => {
		const neonToken = process.env["NEON_API_KEY"];
		if (!process.env["NEON_DATABASE_URL"] && !neonToken) return json$1({ error: "Neon is not configured on the server." }, 500);
		return json$1({
			ok: true,
			synced: true,
			note: "Neon table queries are not wired yet."
		}, 200);
	}
} } });
var json = (body, status) => new Response(JSON.stringify(body), {
	status,
	headers: { "Content-Type": "application/json" }
});
var PROXIES = {
	gateway: {
		upstream: "https://ai-gateway.vercel.sh/v1",
		envKey: "AI_GATEWAY_API_KEY",
		allowed: [
			"/models",
			"/chat/completions",
			"/responses"
		],
		missingKeyMessage: "Server AI_GATEWAY_API_KEY is not configured.",
		unsupportedMessage: "Unsupported gateway path.",
		defaultModel: "openai/gpt-4o-mini",
		stream: true
	},
	arena: {
		upstream: "https://api.arena.ai/v1",
		envKey: "ARENA_API_KEY",
		allowed: [
			"/models",
			"/chat/completions",
			"/responses"
		],
		missingKeyMessage: "Server ARENA_API_KEY is not configured.",
		unsupportedMessage: "Unsupported Arena proxy path.",
		stream: true
	},
	nearai: {
		upstream: "https://cloud-api.near.ai/v1",
		envKey: "NEAR_AI_API_KEY",
		allowed: [
			"/models",
			"/chat/completions",
			"/responses"
		],
		missingKeyMessage: "Server NEAR_AI_API_KEY is not configured.",
		unsupportedMessage: "Unsupported NEAR AI path.",
		stream: true
	},
	abliteration: {
		upstream: "https://api.abliteration.ai/v1",
		envKey: "ABLITERATION_API_KEY",
		allowed: [
			"/models",
			"/chat/completions",
			"/responses"
		],
		missingKeyMessage: "Server ABLITERATION_API_KEY is not configured.",
		unsupportedMessage: "Unsupported Abliteration path.",
		stream: true
	},
	coarena: {
		upstream: "https://coarena.ai/api/v1",
		envKey: "COARENA_API_KEY",
		allowed: ["/models", "/chat/completions"],
		missingKeyMessage: "Server COARENA_API_KEY is not configured.",
		unsupportedMessage: "Unsupported proxy path.",
		stream: false
	}
};
/**
* Forwards a request to the provider. The path comes from the URL suffix
* (/api/gateway/chat/completions, which is what the app calls) or from ?path=
* (the original Vercel form).
*/
async function proxyAiRequest(request, config, splat) {
	const apiKey = process.env[config.envKey];
	if (!apiKey) return json({ error: config.missingKeyMessage }, 500);
	const url = new URL(request.url);
	const isGet = request.method === "GET";
	const path = (splat ? `/${splat.replace(/^\/+|\/+$/g, "")}` : "") || url.searchParams.get("path") || (isGet ? "/models" : "/chat/completions");
	if (!config.allowed.includes(path)) return json({ error: config.unsupportedMessage }, 400);
	let body;
	if (!isGet) if (config.defaultModel) {
		const raw = await request.json().catch(() => ({}));
		body = JSON.stringify({
			...raw,
			model: raw["model"] || config.defaultModel
		});
	} else body = await request.text();
	let upstream;
	for (let attempt = 0; attempt < 2; attempt += 1) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 25e3);
		try {
			upstream = await fetch(`${config.upstream}${path}`, {
				method: request.method,
				headers: {
					Authorization: `Bearer ${apiKey}`,
					...isGet ? {} : { "Content-Type": "application/json" }
				},
				...body === void 0 ? {} : { body },
				signal: controller.signal
			});
		} catch (error) {
			if (attempt === 1) return json({ error: "AI service timed out. Please try again shortly." }, 504);
		} finally {
			clearTimeout(timer);
		}
		if (upstream && upstream.status !== 429 && upstream.status < 500) break;
		if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 350));
	}
	if (!upstream) return json({ error: "AI service is temporarily unavailable. Please try again." }, 503);
	const contentType = upstream.headers.get("Content-Type") ?? "application/json";
	if (!config.stream) return new Response(await upstream.text(), {
		status: upstream.status,
		headers: { "Content-Type": contentType }
	});
	return new Response(upstream.body, {
		status: upstream.status,
		headers: {
			"Content-Type": contentType,
			"Cache-Control": "no-cache"
		}
	});
}
var Route$4 = createFileRoute("/api/abliteration/$")({ server: { handlers: {
	GET: ({ request, params }) => proxyAiRequest(request, PROXIES.abliteration, params._splat),
	POST: ({ request, params }) => proxyAiRequest(request, PROXIES.abliteration, params._splat)
} } });
var Route$3 = createFileRoute("/api/arena/$")({ server: { handlers: {
	GET: ({ request, params }) => proxyAiRequest(request, PROXIES.arena, params._splat),
	POST: ({ request, params }) => proxyAiRequest(request, PROXIES.arena, params._splat)
} } });
var Route$2 = createFileRoute("/api/coarena/$")({ server: { handlers: {
	GET: ({ request, params }) => proxyAiRequest(request, PROXIES.coarena, params._splat),
	POST: ({ request, params }) => proxyAiRequest(request, PROXIES.coarena, params._splat)
} } });
var Route$1 = createFileRoute("/api/gateway/$")({ server: { handlers: {
	GET: ({ request, params }) => proxyAiRequest(request, PROXIES.gateway, params._splat),
	POST: ({ request, params }) => proxyAiRequest(request, PROXIES.gateway, params._splat)
} } });
var Route = createFileRoute("/api/nearai/$")({ server: { handlers: {
	GET: ({ request, params }) => proxyAiRequest(request, PROXIES.nearai, params._splat),
	POST: ({ request, params }) => proxyAiRequest(request, PROXIES.nearai, params._splat)
} } });
var rootRouteChildren = {
	IndexRoute: Route$7.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$8
	}),
	ApiChatRoute: Route$6.update({
		id: "/api/chat",
		path: "/api/chat",
		getParentRoute: () => Route$8
	}),
	ApiNeonRoute: Route$5.update({
		id: "/api/neon",
		path: "/api/neon",
		getParentRoute: () => Route$8
	}),
	ApiAbliterationSplatRoute: Route$4.update({
		id: "/api/abliteration/$",
		path: "/api/abliteration/$",
		getParentRoute: () => Route$8
	}),
	ApiArenaSplatRoute: Route$3.update({
		id: "/api/arena/$",
		path: "/api/arena/$",
		getParentRoute: () => Route$8
	}),
	ApiCoarenaSplatRoute: Route$2.update({
		id: "/api/coarena/$",
		path: "/api/coarena/$",
		getParentRoute: () => Route$8
	}),
	ApiGatewaySplatRoute: Route$1.update({
		id: "/api/gateway/$",
		path: "/api/gateway/$",
		getParentRoute: () => Route$8
	}),
	ApiNearaiSplatRoute: Route.update({
		id: "/api/nearai/$",
		path: "/api/nearai/$",
		getParentRoute: () => Route$8
	})
};
var routeTree = Route$8._addFileChildren(rootRouteChildren)._addFileTypes();
var getRouter = () => {
	const queryClient = new QueryClient();
	return createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { getRouter };
