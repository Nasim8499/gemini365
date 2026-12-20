import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Copy,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { cn } from "../utils/cn";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type Check = { ok: boolean | null; detail: string };
type LaunchSteps = { build: boolean; push: boolean; host: boolean; test: boolean };
type Checks = {
  secureOrigin: Check;
  manifest: Check;
  icons: Check;
  serviceWorker: Check;
  offlineShell: Check;
  install: Check;
};

type Props = { onClose: () => void; provider?: string };

const initialChecks: Checks = {
  secureOrigin: { ok: null, detail: "Checking secure context…" },
  manifest: { ok: null, detail: "Checking web app manifest…" },
  icons: { ok: null, detail: "Checking install icons…" },
  serviceWorker: { ok: null, detail: "Checking service worker…" },
  offlineShell: { ok: null, detail: "Checking cached app shell…" },
  install: { ok: null, detail: "Checking installation state…" },
};

export default function LaunchDashboard({ onClose, provider = "builtin" }: Props) {
  const [checks, setChecks] = useState(initialChecks);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState("");
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">("desktop");
  const [steps, setSteps] = useState<LaunchSteps>(() => {
    try {
      const saved = localStorage.getItem("visahobe.launch-checklist.v1");
      return saved
        ? { build: false, push: false, host: false, test: false, ...JSON.parse(saved) }
        : { build: false, push: false, host: false, test: false };
    } catch {
      return { build: false, push: false, host: false, test: false };
    }
  });

  const runChecks = useCallback(async () => {
    setChecking(true);
    const result: Checks = {
      secureOrigin: {
        ok: isSecureContext,
        detail: isSecureContext
          ? "Secure origin (PWA features are permitted)."
          : "Use HTTPS in production. HTTP is limited to localhost.",
      },
      manifest: { ok: false, detail: "Manifest was not found." },
      icons: { ok: false, detail: "App icon files were not found." },
      serviceWorker: { ok: false, detail: "Service worker is not registered." },
      offlineShell: { ok: false, detail: "No precached app assets were found yet." },
      install: { ok: false, detail: "This site is not installed on this device." },
    };

    try {
      const response = await fetch("/manifest.webmanifest", { cache: "no-store" });
      if (response.ok) {
        const manifest = (await response.json()) as {
          name?: string;
          start_url?: string;
          icons?: { src?: string }[];
        };
        const valid = Boolean(manifest.name && manifest.start_url && manifest.icons?.length);
        result.manifest = {
          ok: valid,
          detail: valid
            ? `${manifest.name} · start URL ${manifest.start_url} · ${manifest.icons!.length} icon(s).`
            : "Manifest loaded but is missing a name, start URL, or icons.",
        };
        const iconPaths = [
          ...new Set(
            (manifest.icons ?? [])
              .map((icon) => icon.src)
              .filter((src): src is string => Boolean(src)),
          ),
        ];
        const iconResults = await Promise.all(
          iconPaths.map(async (path) => {
            try {
              return (await fetch(path, { method: "HEAD", cache: "no-store" })).ok;
            } catch {
              return false;
            }
          }),
        );
        const iconOk = iconPaths.length > 0 && iconResults.every(Boolean);
        result.icons = {
          ok: iconOk,
          detail: iconOk
            ? `${iconPaths.length} manifest icon file(s) respond successfully.`
            : "One or more manifest icon files are missing; check the deployment assets.",
        };
      }
    } catch {
      result.manifest = {
        ok: false,
        detail: "Manifest request failed. Check the deployed site and network.",
      };
    }

    if ("serviceWorker" in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        const active = registrations.some((registration) =>
          Boolean(registration.active || registration.waiting || registration.installing),
        );
        result.serviceWorker = {
          ok: active,
          detail: active
            ? `Registered (${registrations.length} registration${registrations.length === 1 ? "" : "s"}); active controller ${navigator.serviceWorker.controller ? "ready" : "waiting for first load"}.`
            : "Supported, but no registration is active. Reload the site once after deployment.",
        };
      } catch {
        result.serviceWorker = {
          ok: false,
          detail: "Could not inspect service-worker registrations.",
        };
      }
    } else {
      result.serviceWorker = {
        ok: false,
        detail: "This browser does not support service workers.",
      };
    }

    if ("caches" in window) {
      try {
        const names = await caches.keys();
        const appCaches = names.filter((name) => /workbox|precache|vite/i.test(name));
        result.offlineShell = {
          ok: appCaches.length > 0,
          detail: appCaches.length
            ? `${appCaches.length} app cache(s) found. First offline visit needs a successful online load.`
            : "No app precache found. Visit once online and check again after the service worker activates.",
        };
      } catch {
        result.offlineShell = {
          ok: false,
          detail: "Cache Storage could not be inspected in this browser.",
        };
      }
    } else {
      result.offlineShell = {
        ok: false,
        detail: "Cache Storage is not available in this browser.",
      };
    }

    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    result.install = {
      ok: standalone,
      detail: standalone
        ? "Running as an installed home-screen app."
        : installEvent
          ? "This browser can show its native install prompt."
          : platform === "ios"
            ? "On iPhone/iPad: open in Safari, tap Share, then Add to Home Screen."
            : "Use the browser menu and choose Install app or Add to Home screen.",
    };
    setChecks(result);
    setChecking(false);
  }, [installEvent, platform]);

  useEffect(() => {
    const ua = navigator.userAgent;
    setPlatform(
      /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
        ? "ios"
        : /Android/i.test(ua)
          ? "android"
          : "desktop",
    );
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    void runChecks();
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, [runChecks]);

  useEffect(() => {
    try {
      localStorage.setItem("visahobe.launch-checklist.v1", JSON.stringify(steps));
    } catch {
      // A checklist is a convenience, not a prerequisite for deployment.
    }
  }, [steps]);

  const copyLiveUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
      setInstallMessage(
        "Copy was blocked by the browser. Select and copy the address bar URL instead.",
      );
    }
  };

  const doInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    setInstallMessage(
      choice?.outcome === "accepted"
        ? "Install accepted. Look for VisaHOBe on your home screen."
        : "Install dismissed. You can install later from your browser menu.",
    );
    setInstallEvent(null);
    void runChecks();
  };

  const checkRows = [
    ["Secure production origin", checks.secureOrigin],
    ["Web app manifest", checks.manifest],
    ["Install icons", checks.icons],
    ["Service worker", checks.serviceWorker],
    ["Offline app shell", checks.offlineShell],
    ["Home-screen installation", checks.install],
  ] as const;
  const doneCount = checkRows.filter(([, check]) => check.ok).length;
  const knownCount = checkRows.filter(([, check]) => check.ok !== null).length;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/45 p-0 backdrop-blur-sm sm:grid sm:place-items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="launch-title"
        className="safe-pt safe-pb thin-scroll flex h-[100dvh] w-full flex-col overflow-y-auto bg-[#f7f8f7] text-slate-900 sm:h-auto sm:max-h-[92dvh] sm:max-w-3xl sm:rounded-[28px] sm:border sm:border-white/70 sm:shadow-[0_16px_60px_rgba(0,0,0,.24)]"
      >
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-black/[0.06] bg-white/85 px-4 py-3 backdrop-blur-2xl sm:px-6">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#075E54] text-white">
            <ShieldCheck size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#075E54]">
              Owner Launch Center
            </p>
            <h2 id="launch-title" className="truncate text-lg font-semibold">
              Prepare your app to go live
            </h2>
          </div>
          <button
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5"
            aria-label="Close launch center"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </header>

        <div className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6">
          <section className="rounded-3xl border border-white bg-white/80 p-4 shadow-[0_8px_32px_rgba(0,0,0,.06)] backdrop-blur-2xl sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">Live readiness</h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  These checks inspect this browser’s current deployment. Secret values and remote
                  build logs are never read or exposed here.
                </p>
              </div>
              <button
                onClick={() => void runChecks()}
                disabled={checking}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-black/10 px-3 text-xs font-medium hover:bg-slate-50 disabled:opacity-60"
              >
                {checking ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <RefreshCw size={14} />
                )}{" "}
                Refresh
              </button>
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#075E54]/[0.06] p-3">
              <div className="text-xl font-semibold tabular-nums text-[#075E54]">
                {doneCount}
                <span className="text-sm font-normal text-slate-500">/{knownCount}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold">PWA checks passing</div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full bg-[#075E54] transition-[width]"
                    style={{ width: `${knownCount ? (doneCount / knownCount) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="mt-2 divide-y divide-black/[0.05]">
              {checkRows.map(([title, check]) => (
                <div key={title} className="flex items-start gap-3 py-3">
                  <span
                    className={cn(
                      "mt-0.5",
                      check.ok === true
                        ? "text-emerald-600"
                        : check.ok === false
                          ? "text-amber-600"
                          : "text-slate-400",
                    )}
                  >
                    {checking && check.ok === null ? (
                      <LoaderCircle className="animate-spin" size={17} />
                    ) : check.ok ? (
                      <CheckCircle2 size={17} />
                    ) : (
                      <Circle size={17} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{title}</div>
                    <p className="mt-0.5 text-xs leading-5 text-slate-600">{check.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white bg-white/80 p-4 shadow-[0_8px_32px_rgba(0,0,0,.06)] backdrop-blur-2xl sm:p-5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="text-[#075E54]" size={18} />
                <h3 className="font-semibold">Deployment checklist</h3>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Deploy from your connected Git host or hosting provider. This client cannot trigger
                a deployment without a configured, authorized hosting integration.
              </p>
              <div className="mt-3 space-y-2">
                {(
                  [
                    ["build", "Build passes locally"],
                    ["push", "Push the reviewed commit"],
                    ["host", "Hosting deployment is Ready"],
                    ["test", "Open the live URL and smoke-test install"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl p-2 text-sm hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={steps[key]}
                      onChange={(event) =>
                        setSteps((current) => ({ ...current, [key]: event.target.checked }))
                      }
                      className="h-4 w-4 accent-[#075E54]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="https://vercel.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#075E54] px-4 text-sm font-medium text-white"
                >
                  Open Vercel dashboard <ExternalLink size={14} />
                </a>
                <button
                  onClick={() => void copyLiveUrl()}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-black/10 px-4 text-sm font-medium hover:bg-slate-50"
                >
                  <Copy size={14} />
                  {copied ? "Copied" : "Copy live URL"}
                </button>
              </div>
              <p className="mt-3 break-all text-[11px] text-slate-500">
                Current origin: {window.location.origin}
              </p>
            </div>

            <div className="rounded-3xl border border-white bg-white/80 p-4 shadow-[0_8px_32px_rgba(0,0,0,.06)] backdrop-blur-2xl sm:p-5">
              <div className="flex items-center gap-2">
                <Smartphone className="text-[#075E54]" size={18} />
                <h3 className="font-semibold">Install & mobile preview</h3>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Current device:{" "}
                {platform === "ios"
                  ? "iPhone / iPad"
                  : platform === "android"
                    ? "Android"
                    : "Desktop or other"}
                . Safe-area padding is included for notch and home-indicator devices.
              </p>
              <div className="relative mx-auto mt-4 w-full max-w-[230px] rounded-[30px] border-[5px] border-slate-800 bg-slate-800 p-1.5 shadow-xl">
                <div className="relative h-44 overflow-hidden rounded-[22px] bg-gradient-to-b from-[#f7f8f7] to-white">
                  <div className="absolute inset-x-0 top-0 h-7 bg-white/75" />
                  <div className="absolute left-1/2 top-1.5 h-3 w-16 -translate-x-1/2 rounded-full bg-slate-900" />
                  <div className="mx-3 mt-10 rounded-2xl border border-white bg-white/75 p-3 text-center shadow-sm">
                    <img src="/icon.svg" alt="VisaHOBe app icon" className="mx-auto h-9 w-9" />
                    <p className="mt-1 text-xs font-semibold">VisaHOBe</p>
                    <p className="text-[9px] text-slate-500">Safe-area preview</p>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 flex h-5 items-center justify-center bg-white/70">
                    <span className="h-1 w-14 rounded-full bg-slate-700/70" />
                  </div>
                </div>
              </div>
              {installEvent ? (
                <button
                  onClick={() => void doInstall()}
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#075E54] px-4 text-sm font-semibold text-white"
                >
                  Install VisaHOBe <ArrowRight size={15} />
                </button>
              ) : (
                <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                  {platform === "ios"
                    ? "On iOS: open this site in Safari → Share → Add to Home Screen. iOS does not expose a web install prompt."
                    : "On Android: use Chrome’s menu → Install app / Add to Home screen. The native prompt appears when browser install criteria are met."}
                </p>
              )}
              {installMessage && (
                <p role="status" className="mt-2 text-xs text-[#075E54]">
                  {installMessage}
                </p>
              )}
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-600">
                AI mode:{" "}
                <b className="font-medium text-slate-800">
                  {provider === "builtin"
                    ? "Built-in offline"
                    : provider === "nearai"
                      ? "NEAR AI (server key required)"
                      : "Abliteration (server key required)"}
                </b>
                .{" "}
                {provider === "builtin"
                  ? "No AI credential is needed for local editing."
                  : `Before deploying, configure ${provider === "nearai" ? "NEAR_AI_API_KEY" : "ABLITERATION_API_KEY"} in your hosting provider’s server environment.`}{" "}
                Secret values cannot be inspected from this browser; never paste a production key
                into this dashboard.
              </p>
            </div>
          </section>

          <p className="px-1 text-[11px] leading-5 text-slate-500">
            No automatic deploy has been started. Review the deployment in your hosting provider
            before sharing the live URL. A successful PWA check is not a substitute for verifying
            the deployed app on a real phone.
          </p>
        </div>
      </section>
    </div>
  );
}
