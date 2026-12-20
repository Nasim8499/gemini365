import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Search, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type Skill = { id: string; name: string; group: string; blurb: string };

/** The 48-skill library, workbench-wide: same list the API serves. */
export default function SkillsPanel({ onUsePrompt }: { onUsePrompt: (text: string) => void }) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [group, setGroup] = useState("All");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("Fiji");
  const [visa, setVisa] = useState("work permit");
  const [active, setActive] = useState<Skill | null>(null);
  const [answer, setAnswer] = useState("");
  const [note, setNote] = useState("Pick a skill to run it.");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/skills")
      .then((r) => r.json())
      .then((d: { skills?: Skill[]; groups?: string[] }) => {
        setSkills(d.skills ?? []);
        setGroups(d.groups ?? []);
        setNote(`${d.skills?.length ?? 0} skills · always available`);
      })
      .catch(() => setNote("Could not load the skill library."));
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter(
      (s) =>
        (group === "All" || s.group === group) &&
        (!q || `${s.name} ${s.blurb} ${s.group}`.toLowerCase().includes(q)),
    );
  }, [skills, group, query]);

  const run = async (skill: Skill) => {
    setActive(skill);
    setAnswer("");
    setBusy(true);
    setNote("Writing…");
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId: skill.id, country, visa }),
      });
      const type = res.headers.get("content-type") ?? "";
      if (type.includes("application/json") || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { detail?: string };
        setNote(data.detail ?? `No answer (HTTP ${res.status}).`);
        return;
      }
      const model = res.headers.get("x-model") ?? "model";
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of decoder.decode(value, { stream: true }).split("\n")) {
          const raw = line.replace(/^data:\s*/, "").trim();
          if (!raw || raw === "[DONE]") continue;
          try {
            const chunk = JSON.parse(raw) as { choices?: { delta?: { content?: string } }[] };
            const piece = chunk.choices?.[0]?.delta?.content ?? "";
            if (piece) {
              text += piece;
              setAnswer(text);
            }
          } catch {
            /* ignore keep-alives */
          }
        }
        setNote(`${model} · ${text.length} chars`);
      }
      if (!text.trim()) setNote("The model returned nothing. Try another skill.");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <main className="thin-scroll flex-1 overflow-y-auto p-5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="Country"
          className="w-24 rounded-full bg-white/80 px-3 py-1.5 text-xs ring-1 ring-black/5 outline-none focus:ring-2 focus:ring-g-blue/30"
        />
        <input
          value={visa}
          onChange={(e) => setVisa(e.target.value)}
          placeholder="Visa route"
          className="w-32 rounded-full bg-white/80 px-3 py-1.5 text-xs ring-1 ring-black/5 outline-none focus:ring-2 focus:ring-g-blue/30"
        />
        <span className="text-[11px] text-g-sub">{note}</span>
      </div>

      <div className="relative mt-3">
        <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-g-sub" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search skills"
          className="w-full rounded-2xl bg-white/80 py-2 pl-9 pr-3 text-sm ring-1 ring-black/5 outline-none focus:ring-2 focus:ring-g-blue/30"
        />
      </div>

      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
        {["All", ...groups].map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-xs transition",
              group === g ? "bg-g-blue/15 font-medium text-[#041e49]" : "text-g-sub hover:bg-black/5",
            )}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {shown.map((s) => (
          <button
            key={s.id}
            onClick={() => void run(s)}
            className={cn(
              "reply-card rounded-2xl bg-white/80 p-3 text-left ring-1 ring-black/5 transition hover:bg-white",
              active?.id === s.id && "ring-2 ring-g-blue/40",
            )}
          >
            <div className="text-sm font-medium text-g-ink">{s.name}</div>
            <div className="mt-0.5 text-xs leading-5 text-g-sub">{s.blurb}</div>
            <div className="mt-1 text-[10px] uppercase tracking-wider text-g-blue/70">{s.group}</div>
          </button>
        ))}
      </div>

      {active && (
        <section className="reply-enter mt-4 rounded-2xl bg-white/85 p-4 ring-1 ring-black/5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-g-ink">{active.name}</h3>
            <button onClick={() => void copy()} className="tactile flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-g-sub hover:bg-black/5">
              {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {answer ? (
            <div className="reply-text mt-2 whitespace-pre-wrap">
              {answer}
              {busy && <span className="reply-streaming" />}
            </div>
          ) : (
            <p className="mt-2 inline-flex items-center gap-2 text-sm text-g-sub">
              <Sparkles size={15} className="animate-spin" /> {busy ? "Writing a long answer…" : "No answer yet."}
            </p>
          )}
          <button
            onClick={() => onUsePrompt(`Use the ${active.name} skill for ${country} ${visa}.`)}
            className="mt-3 rounded-full bg-g-ink px-3 py-1.5 text-xs text-white"
          >
            Continue in chat
          </button>
        </section>
      )}
    </main>
  );
}
