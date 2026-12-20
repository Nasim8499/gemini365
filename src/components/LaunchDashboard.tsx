import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Copy, ExternalLink, X } from "lucide-react";

type InstallPromptEvent = Event & { prompt: () => Promise<void> };

export default function LaunchDashboard({ onClose }: { onClose: () => void }) {
  const [sw, setSw] = useState("Checking…");
  const [copied, setCopied] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  useEffect(() => {
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    if (!("serviceWorker" in navigator)) {
      setSw("Unsupported in this browser");
      return;
    }
    navigator.serviceWorker
      .getRegistrations()
      .then((r) =>
        setSw(
          r.length
            ? `Active (${r.length} registration${r.length === 1 ? "" : "s"})`
            : "Not registered",
        ),
      )
      .catch(() => setSw("Could not inspect"));
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);
  const rows = [
    ["App route responds", "This dashboard loaded successfully", true],
    ["PWA manifest", "public/manifest.webmanifest is included", true],
    ["Service worker / offline cache", sw, sw.startsWith("Active")],
    ["AI Gateway secret", "Set AI_GATEWAY_API_KEY in deployment environment", false],
    ["Groq provider", "Optional: configure only if a server route is implemented", false],
    ["Custom domain", location.host, false],
    ["Build status", "Runtime cannot inspect deployment build logs", false],
    ["Icons and safe area", "Review app icon and mobile notch/home-indicator preview", true],
  ] as const;
  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center bg-black/40 p-3 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="launch-title"
        className="thin-scroll max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
      >
        <header className="flex items-start justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-blue-700">
              Owner tools
            </div>
            <h2 id="launch-title" className="mt-1 text-2xl font-semibold">
              Launch dashboard
            </h2>
            <p className="mt-1 text-sm text-g-sub">
              Live checks available in this browser; deployment secrets and build logs must be
              verified in your hosting dashboard.
            </p>
          </div>
          <button
            className="rounded-full p-2 hover:bg-g-hover"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>
        <div
          className="mt-5 rounded-2xl border border-black/5 bg-gradient-to-br from-slate-50 to-blue-50 p-4"
          style={{
            paddingTop: "max(1rem, env(safe-area-inset-top))",
            paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Mobile install walkthrough</div>
              <p className="mt-1 text-xs leading-5 text-g-sub">
                Manifest has VisaHOBe branding and a scalable SVG icon. Check notch and
                home-indicator clearance in this safe-area preview. iOS: use Safari → Share → Add to
                Home Screen.
              </p>
            </div>
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm">
              <img src="/icon.svg" alt="VisaHOBe app icon" className="h-9 w-9" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              disabled={!installEvent}
              onClick={async () => {
                await installEvent?.prompt?.();
                setInstallEvent(null);
              }}
              className="rounded-full bg-g-ink px-4 py-2 text-xs text-white disabled:opacity-50"
            >
              {installEvent
                ? "Preview & install PWA"
                : "Install prompt unavailable in this browser"}
            </button>
            <a
              href="/manifest.webmanifest"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-white px-4 py-2 text-xs text-g-ink"
            >
              Inspect manifest
            </a>
          </div>
        </div>
        <div className="mt-5 divide-y divide-black/5 rounded-2xl border border-black/5">
          {rows.map(([title, detail, ok]) => (
            <div key={title} className="flex items-center gap-3 px-4 py-3">
              <span className={ok ? "text-emerald-600" : "text-amber-600"}>
                {ok ? <CheckCircle2 size={18} /> : <Circle size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{title}</div>
                <div className="break-words text-xs text-g-sub">{detail}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-blue-50 p-4 text-sm leading-6 text-blue-950">
          <b>Pre-release:</b> verify production deployment health and environment variables in
          Vercel, check / and /api/gateway/models, confirm manifest icons and offline behavior, then
          test installation on iOS and Android. This client cannot run a production build or publish
          on your behalf.
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="flex items-center gap-2 rounded-full bg-g-ink px-4 py-2 text-sm text-white"
            onClick={async () => {
              await navigator.clipboard?.writeText(location.origin);
              setCopied(true);
            }}
          >
            <Copy size={15} />
            {copied ? "URL copied" : "Copy live URL"}
          </button>
          <a
            className="flex items-center gap-2 rounded-full bg-g-surface px-4 py-2 text-sm"
            href="https://vercel.com/dashboard"
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={15} />
            Open Vercel
          </a>
        </div>
      </section>
    </div>
  );
}
