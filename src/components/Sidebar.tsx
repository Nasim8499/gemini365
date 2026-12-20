import { Brain, Building2, FolderOpen, HelpCircle, Menu, Monitor, Pencil, Settings, FileText, Image as ImageIcon, Sparkles } from "lucide-react";
import type { Doc } from "../lib/types";
import { cn } from "../utils/cn";

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  docs: Doc[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onSettings: () => void;
  onHelp: () => void;
  onAgent: () => void;
  onDrive: () => void;
  onGbp: () => void;
  onBrowser: () => void;
  onSkills: () => void;
}

export default function Sidebar({ open, setOpen, docs, activeId, onSelect, onNew, onSettings, onHelp, onAgent, onDrive, onGbp, onBrowser, onSkills }: Props) {
  return (
    <>
      {/* mobile scrim */}
      <div
        onClick={() => setOpen(false)}
        className={cn("fixed inset-0 z-30 bg-black/20 backdrop-blur-[2px] transition-opacity md:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <aside
        className={cn(
          "liquid-glass safe-pt safe-pb fixed z-40 flex h-[100dvh] flex-col transition-[width,transform] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] md:static md:z-10",
          open ? "w-[280px] translate-x-0" : "w-[280px] -translate-x-full md:w-[72px] md:translate-x-0"
        )}
      >
        <div className="flex h-16 items-center px-4">
          <button onClick={() => setOpen(!open)} className="tactile grid h-11 w-11 place-items-center rounded-full text-g-sub hover:bg-black/5" aria-label="Menu">
            <Menu size={22} />
          </button>
        </div>

        <div className="px-4 pb-2 pt-1">
          <button
            onClick={onNew}
            className={cn(
              "tactile flex h-12 items-center gap-3 rounded-full bg-white/80 text-sm font-medium text-g-sub shadow-sm ring-1 ring-black/5 hover:bg-white",
              open ? "w-[148px] px-4" : "w-11 justify-center md:w-11"
            )}
          >
            <Pencil size={18} className="shrink-0" />
            {open && <span className="whitespace-nowrap text-g-ink">New edit</span>}
          </button>
        </div>

        <div className={cn("mt-4 min-h-0 flex-1 overflow-y-auto px-3 thin-scroll", !open && "md:hidden")}>
          <div className="px-3 pb-2 text-sm font-medium text-g-ink">Recent</div>
          {docs.length === 0 && <div className="px-3 text-sm text-g-sub">Documents you open will show up here.</div>}
          {docs.map((d) => (
            <button
              key={d.id}
              onClick={() => onSelect(d.id)}
              className={cn(
                "tactile group mb-0.5 flex w-full items-center gap-3 rounded-full px-3 py-2 text-left text-sm",
                d.id === activeId ? "bg-g-active text-[#041e49]" : "text-g-ink hover:bg-black/5"
              )}
            >
              <img src={d.thumb} alt="" className="h-7 w-7 shrink-0 rounded-md object-cover ring-1 ring-black/10" />
              <span className="min-w-0 flex-1 truncate">{d.name}</span>
              {d.kind === "pdf" ? <FileText size={15} className="shrink-0 text-g-sub" /> : <ImageIcon size={15} className="shrink-0 text-g-sub" />}
            </button>
          ))}
        </div>

        <div className="mt-auto space-y-0.5 px-4 pb-4">
          <SideLink open={open} icon={<FolderOpen size={20} />} label="Google Drive" onClick={onDrive} />
          <SideLink open={open} icon={<Building2 size={20} />} label="Business Profile" onClick={onGbp} />
          <SideLink open={open} icon={<Monitor size={20} />} label="Cloud Browser" onClick={onBrowser} />
          <SideLink open={open} icon={<Sparkles size={20} />} label="Skills" onClick={onSkills} />
          <SideLink open={open} icon={<Brain size={20} />} label="Agent workspace" onClick={onAgent} />
          <SideLink open={open} icon={<HelpCircle size={20} />} label="Help" onClick={onHelp} />
          <SideLink open={open} icon={<Settings size={20} />} label="Settings" onClick={onSettings} />
        </div>
      </aside>
    </>
  );
}

function SideLink({ open, icon, label, onClick }: { open: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("tactile flex h-11 items-center gap-3 rounded-full text-sm text-g-ink hover:bg-black/5", open ? "w-full px-3" : "w-11 justify-center")}>
      <span className="text-g-sub">{icon}</span>
      {open && <span>{label}</span>}
    </button>
  );
}
