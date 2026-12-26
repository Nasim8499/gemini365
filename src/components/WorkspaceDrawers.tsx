import { useState } from "react";
import {
  Building2, CheckCircle2, Cloud, ExternalLink, FileText, FolderOpen, Globe, Hand, Monitor, Plus, RefreshCw, Search, ShieldCheck, Sparkles, Star, X,
} from "lucide-react";
import { cn } from "../utils/cn";
import SkillsPanel from "./SkillsPanel";

export type DrawerKind = "drive" | "gbp" | "browser" | "skills" | null;

type DriveEntry = { id: string; name: string; type: "doc" | "pdf" | "sheet"; updated: string };
type BrowserStep = { id: string; label: string; status: "done" | "active" | "queued" };

const INITIAL_DRIVE: DriveEntry[] = [
  { id: "d1", name: "Applicant Checklist — VisaHOBe.gdoc", type: "doc", updated: "Just now" },
  { id: "d2", name: "Cover Letter Template (EN/BN).gdoc", type: "doc", updated: "2h ago" },
  { id: "d3", name: "Visa Document Tracker.gsheet", type: "sheet", updated: "Today" },
  { id: "d4", name: "Passport Scan Package.pdf", type: "pdf", updated: "Yesterday" },
];

const INITIAL_STEPS: BrowserStep[] = [
  { id: "s1", label: "Launch cloud browser viewport", status: "done" },
  { id: "s2", label: "Load target portal & inspect form layout", status: "active" },
  { id: "s3", label: "Pause for user verification / Handoff", status: "queued" },
];

export default function WorkspaceDrawers({
  kind,
  onClose,
  onUsePrompt,
}: {
  kind: DrawerKind;
  onClose: () => void;
  onUsePrompt: (text: string) => void;
}) {
  const [driveQuery, setDriveQuery] = useState("");
  const [driveItems, setDriveItems] = useState<DriveEntry[]>(INITIAL_DRIVE);
  const [newDocName, setNewDocName] = useState("");
  const [driveSynced, setDriveSynced] = useState(true);

  const [gbpStatus, setGbpStatus] = useState("Connected via Lovable");
  const [gbpPostDraft, setGbpPostDraft] = useState("");
  const [gbpPosts, setGbpPosts] = useState([
    { id: "p1", text: "Visa document review & checklist assistance open Sun–Thu.", time: "Today" },
  ]);

  const [browserUrl, setBrowserUrl] = useState("https://visahobe-file-editor.vercel.app");
  const [activeUrl, setActiveUrl] = useState("https://visahobe-file-editor.vercel.app");
  const [handoff, setHandoff] = useState(false);
  const [steps, setSteps] = useState<BrowserStep[]>(INITIAL_STEPS);

  if (!kind) return null;

  const filteredDrive = driveItems.filter((item) =>
    item.name.toLowerCase().includes(driveQuery.trim().toLowerCase())
  );

  const createDoc = () => {
    const clean = newDocName.trim();
    if (!clean) return;
    const item: DriveEntry = {
      id: `doc-${Date.now()}`,
      name: clean.endsWith(".gdoc") ? clean : `${clean}.gdoc`,
      type: "doc",
      updated: "Just now",
    };
    setDriveItems((old) => [item, ...old]);
    setNewDocName("");
  };

  const publishPost = () => {
    const clean = gbpPostDraft.trim();
    if (!clean) return;
    setGbpPosts((old) => [{ id: `p-${Date.now()}`, text: clean, time: "Draft queued" }, ...old]);
    setGbpPostDraft("");
  };

  const triggerStep = () => {
    setActiveUrl(browserUrl.trim() || activeUrl);
    setSteps([
      { id: "s1", label: "Launch cloud browser viewport", status: "done" },
      { id: "s2", label: `Opened ${browserUrl.trim() || activeUrl}`, status: "done" },
      { id: "s3", label: handoff ? "User Handoff active — you have control" : "Ready for Handoff or next action", status: "active" },
    ]);
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex justify-end bg-black/25 backdrop-blur-md"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className={cn(
          "slide-right liquid-glass-strong safe-pb flex h-[100dvh] w-full flex-col overflow-hidden sm:m-3 sm:h-[calc(100dvh-24px)] sm:rounded-[30px]",
          kind === "browser" ? "max-w-[920px]" : "max-w-[520px]"
        )}
      >
        <header className="safe-pt flex items-center gap-3 border-b border-black/5 px-5 py-3.5">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/80 text-g-blue shadow-sm ring-1 ring-black/5">
            {kind === "drive" && <FolderOpen size={20} />}
            {kind === "gbp" && <Building2 size={20} />}
            {kind === "browser" && <Monitor size={20} />}
            {kind === "skills" && <Sparkles size={20} />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-g-ink">
              {kind === "drive" && "Google Drive & Docs"}
              {kind === "gbp" && "Google Business Profile"}
              {kind === "browser" && "Cloud Browser"}
              {kind === "skills" && "Skills"}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-g-sub">
              <span className="live-dot" aria-hidden="true" />
              {kind === "skills" && <SkillsPanel onUsePrompt={onUsePrompt} />}

        {kind === "drive" && (driveSynced ? "Ready · Lovable connector slot" : "Syncing…")}
              {kind === "gbp" && gbpStatus}
              {kind === "browser" && (handoff ? "Handoff active — Manual control" : "Live preview ready")}
              {kind === "skills" && "48 skills · always available"}
            </div>
          </div>
          <button onClick={onClose} aria-label="Close panel" className="tactile grid h-10 w-10 place-items-center rounded-full hover:bg-black/5">
            <X size={19} />
          </button>
        </header>

        {kind === "drive" && (
          <main className="thin-scroll flex-1 space-y-4 overflow-y-auto p-5">
            <div className="rounded-2xl bg-white/70 p-3 text-xs leading-5 text-g-sub ring-1 ring-black/5">
              Connects with your Lovable Google Drive &amp; Docs integration when deployed with OAuth env vars. In this preview, manage items live in local state.
            </div>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-g-sub" />
              <input
                value={driveQuery}
                onChange={(e) => setDriveQuery(e.target.value)}
                placeholder="Search Drive files & Google Docs…"
                className="w-full rounded-full bg-white/80 py-2.5 pl-10 pr-4 text-sm outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-g-blue/30"
              />
            </div>
            <div className="flex gap-2">
              <input
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                placeholder="New Google Doc title…"
                className="flex-1 rounded-full bg-white/80 px-4 py-2 text-sm outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-g-blue/30"
              />
              <button onClick={createDoc} className="tactile flex items-center gap-1.5 rounded-full bg-g-ink px-4 py-2 text-sm font-medium text-white">
                <Plus size={15} /> Create
              </button>
            </div>
            <div className="space-y-2">
              {filteredDrive.map((item) => (
                <div key={item.id} className="liquid-glass flex items-center gap-3 rounded-2xl p-3.5">
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white", item.type === "doc" ? "bg-[#4285f4]" : item.type === "sheet" ? "bg-[#34a853]" : "bg-[#d96570]")}>
                    <FileText size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-g-ink">{item.name}</div>
                    <div className="text-xs text-g-sub">{item.updated}</div>
                  </div>
                  <button
                    onClick={() => { onUsePrompt(`Summarize and prepare edits for ${item.name}`); onClose(); }}
                    className="tactile rounded-full bg-white px-3 py-1.5 text-xs font-medium text-g-ink ring-1 ring-black/10 hover:bg-g-hover"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => { setDriveSynced(false); window.setTimeout(() => setDriveSynced(true), 600); }}
              className="tactile flex w-full items-center justify-center gap-2 rounded-full bg-white/80 py-2.5 text-sm font-medium text-g-ink ring-1 ring-black/10"
            >
              <RefreshCw size={15} className={!driveSynced ? "animate-spin" : ""} /> Refresh Drive Sync
            </button>
          </main>
        )}

        {kind === "gbp" && (
          <main className="thin-scroll flex-1 space-y-4 overflow-y-auto p-5">
            <div className="liquid-glass rounded-3xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-g-ink">
                    VisaHOBe <CheckCircle2 size={15} className="text-emerald-600" />
                  </div>
                  <p className="mt-0.5 text-xs text-g-sub">Visa Consultancy · Business Profile Workspace</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                  <Star size={12} fill="currentColor" /> Live Slot
                </span>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setGbpStatus("Synced · just now")}
                  className="tactile rounded-full bg-g-ink px-3.5 py-1.5 text-xs font-medium text-white"
                >
                  Sync profile
                </button>
                <button
                  onClick={() => { onUsePrompt("Draft a helpful Google Business Profile update post in Bangla and English for VisaHOBe."); onClose(); }}
                  className="tactile rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-g-ink ring-1 ring-black/10"
                >
                  AI post draft
                </button>
              </div>
            </div>

            <div className="liquid-glass rounded-3xl p-4 space-y-2.5">
              <div className="text-sm font-medium text-g-ink">Quick Post Draft</div>
              <textarea
                rows={3}
                value={gbpPostDraft}
                onChange={(e) => setGbpPostDraft(e.target.value)}
                placeholder="Write a Business Profile update…"
                className="w-full resize-none rounded-2xl bg-white/85 p-3 text-sm outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-g-blue/30"
              />
              <button onClick={publishPost} disabled={!gbpPostDraft.trim()} className="tactile rounded-full bg-g-blue px-4 py-2 text-xs font-medium text-white disabled:opacity-40">
                Queue update
              </button>
            </div>

            <div className="space-y-2">
              {gbpPosts.map((post) => (
                <article key={post.id} className="rounded-2xl bg-white/75 p-3.5 ring-1 ring-black/5">
                  <p className="text-sm text-g-ink">{post.text}</p>
                  <div className="mt-1 text-[11px] text-g-sub">{post.time}</div>
                </article>
              ))}
            </div>
          </main>
        )}

        {kind === "browser" && (
          <main className="flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white/85 px-3.5 py-2 ring-1 ring-black/10">
                <Globe size={15} className="shrink-0 text-g-sub" />
                <input
                  value={browserUrl}
                  onChange={(e) => setBrowserUrl(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") triggerStep(); }}
                  placeholder="https://..."
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
              <button onClick={triggerStep} className="tactile rounded-full bg-g-ink px-4 py-2 text-xs font-medium text-white">
                Open
              </button>
              <button
                onClick={() => setHandoff((h) => !h)}
                className={cn(
                  "tactile flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium",
                  handoff ? "bg-amber-500 text-white shadow-md" : "bg-white text-g-ink ring-1 ring-black/10"
                )}
              >
                <Hand size={14} /> {handoff ? "Handoff Active" : "Handoff to me"}
              </button>
            </div>

            <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_250px]">
              <div className="liquid-glass relative flex min-h-[260px] flex-col overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-black/5 bg-white/60 px-4 py-2 text-xs text-g-sub">
                  <span className="truncate font-mono">{activeUrl}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800">
                    <Cloud size={11} /> {handoff ? "User Control" : "Preview"}
                  </span>
                </div>
                <div className="relative flex flex-1 flex-col items-center justify-center p-6 text-center">
                  <div className={cn("mb-3 grid h-14 w-14 place-items-center rounded-3xl shadow-sm", handoff ? "bg-amber-100 text-amber-700" : "bg-blue-50 text-g-blue")}>
                    {handoff ? <Hand size={26} /> : <Monitor size={26} />}
                  </div>
                  <h3 className="text-base font-semibold text-g-ink">
                    {handoff ? "Browser Handoff Ready" : "Cloud Computer Preview"}
                  </h3>
                  <p className="mt-1 max-w-sm text-xs leading-5 text-g-sub">
                    {handoff
                      ? "Manual takeover is active. Complete login, CAPTCHA, or final submission directly on the target site."
                      : "Stylish Gemini-style remote preview viewport. Connect your Browser Use Cloud URL in deployment env to stream live interactive tabs."}
                  </p>
                  <a
                    href={activeUrl.startsWith("http") ? activeUrl : `https://${activeUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium text-g-ink ring-1 ring-black/10 hover:bg-g-hover"
                  >
                    Open in new tab <ExternalLink size={13} />
                  </a>
                </div>
              </div>

              <aside className="liquid-glass flex flex-col rounded-3xl p-4">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-g-sub">
                  <ShieldCheck size={14} className="text-g-blue" /> Live Work Steps
                </div>
                <div className="space-y-2.5">
                  {steps.map((step) => (
                    <div key={step.id} className="flex items-start gap-2.5 rounded-2xl bg-white/75 p-2.5 text-xs">
                      <span className={cn("mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full", step.status === "done" ? "bg-emerald-500" : step.status === "active" ? "bg-g-blue animate-pulse" : "bg-black/20")} />
                      <span className="leading-4 text-g-ink">{step.label}</span>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          </main>
        )}
      </section>
    </div>
  );
}
