/**
 * The skills library, live in the workbench.
 *
 * Every skills/<slug>/SKILL.md and playbooks/<slug>.md is bundled at build time, so a
 * skill edit ships with the deployment and triggers in real time from the chat text.
 * Nothing here invents a tool: a skill's own fallback rules apply when a tool is missing.
 */

import { runVisaAgentChat, type AgentResult } from "./ai-agent.server";

const skillFiles = import.meta.glob("../../skills/*/SKILL.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const playbookFiles = import.meta.glob("../../playbooks/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const referenceFiles = import.meta.glob("../../reference/*.json", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const behaviorFile = import.meta.glob("../../BEHAVIOR.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export type SkillMeta = {
  slug: string;
  description: string;
  whenToUse: string[];
  inputs: string[];
  hasPlaybook: boolean;
};

function slugOf(path: string): string {
  return path.split("/").slice(-2)[0] ?? "";
}

function frontmatter(raw: string): { meta: Record<string, string | string[]>; body: string } {
  if (!raw.startsWith("---")) return { meta: {}, body: raw };
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { meta: {}, body: raw };
  const block = raw.slice(3, end);
  const body = raw.slice(end + 4);
  const meta: Record<string, string | string[]> = {};
  let key = "";
  for (const line of block.split("\n")) {
    if (!line.trim()) continue;
    const match = /^([a-zA-Z_]+):\s*(.*)$/.exec(line);
    if (match) {
      key = match[1] ?? "";
      const value = (match[2] ?? "").trim().replace(/^"|"$/g, "");
      meta[key] = value ? value : [];
      continue;
    }
    if (line.trimStart().startsWith("- ") && key) {
      const list = Array.isArray(meta[key]) ? (meta[key] as string[]) : [];
      list.push(line.trimStart().slice(2).trim().replace(/^"|"$/g, ""));
      meta[key] = list;
    }
  }
  return { meta, body };
}

function asList(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

const SKILLS: SkillMeta[] = Object.entries(skillFiles)
  .map(([path, raw]) => {
    const slug = slugOf(path);
    const { meta } = frontmatter(raw);
    return {
      slug,
      description: String(meta["description"] ?? "").replace(/^"|"$/g, ""),
      whenToUse: asList(meta["when_to_use"]),
      inputs: asList(meta["inputs"]).map((line) =>
        line.replace(/^name:\s*/, "").replace(/,\s*type:.*$/, ""),
      ),
      hasPlaybook: Object.keys(playbookFiles).some((p) => p.includes(`/${slug}.md`)),
    };
  })
  .filter((skill) => skill.slug)
  .sort((a, b) => a.slug.localeCompare(b.slug));

export function listSkills(): SkillMeta[] {
  return SKILLS;
}

function rawSkill(slug: string): { skill: string; playbook: string } | null {
  const skillEntry = Object.entries(skillFiles).find(([path]) => slugOf(path) === slug);
  if (!skillEntry) return null;
  const playEntry = Object.entries(playbookFiles).find(([path]) => path.endsWith(`/${slug}.md`));
  return { skill: skillEntry[1], playbook: playEntry?.[1] ?? "" };
}

/** Keyword map so a natural-language message triggers the right skill without a menu. */
const TRIGGERS: Record<string, string[]> = {
  "passport-data-page": [
    "passport data page",
    "passport number",
    "mrz",
    "data page",
    "passport theke",
    "পাসপোর্ট",
  ],
  "passport-photo-crop": [
    "photo crop",
    "passport photo",
    "photo size",
    "ছবি",
    "ফটো",
    "35x45",
    "2x2",
  ],
  "document-scan-edit": ["scan clean", "straighten", "deskew", "scan edit", "স্ক্যান"],
  "pdf-to-images": ["pdf to image", "pdf theke image", "convert pdf", "পিডিএফ"],
  "document-checklist": [
    "checklist",
    "document list",
    "ki ki lage",
    "কি কি লাগবে",
    "required documents",
  ],
  "cover-letter": ["cover letter", "covering letter", "কভার লেটার"],
  "itinerary-letter": ["itinerary", "travel plan letter", "ভ্রমণ পরিকল্পনা"],
  "invitation-letter": ["invitation letter", "invite letter", "ইনভিটেশন"],
  "appointment-slip": ["appointment reminder", "appointment slip", "slot reminder", "অ্যাপয়েন্টমেন্ট"],
  "bank-statement-lookalike": ["bank statement summary", "funds summary", "ব্যাংক স্টেটমেন্ট"],
  "stamp-and-seal-add": ["agency mark", "seal", "stamp", "সিল"],
  "visa-sticker-mockup": ["specimen", "mockup", "design preview", "নমুনা"],
};

export function detectSkill(text: string): string | null {
  const lower = (text ?? "").toLowerCase();
  if (!lower.trim()) return null;
  let best: { slug: string; hits: number } | null = null;
  for (const [slug, words] of Object.entries(TRIGGERS)) {
    const hits = words.filter((word) => lower.includes(word)).length;
    if (hits && (!best || hits > best.hits)) best = { slug, hits };
  }
  return best?.slug ?? null;
}

/** Compact skill contract used as a system message, so the answer follows the skill. */
export function skillSystemPrompt(slug: string): string | null {
  const raw = rawSkill(slug);
  if (!raw) return null;
  const behavior = Object.values(behaviorFile)[0] ?? "";
  const compact = behavior.split("## Document integrity")[0]?.trim() ?? "";
  return [
    compact,
    `ACTIVE SKILL: ${slug}`,
    raw.skill.trim(),
    raw.playbook ? `PLAYBOOK:\n${raw.playbook.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 12_000);
}

/**
 * Add the matched skill contract to a chat payload without touching the user's messages.
 * Returns the same payload when no skill matches, so ordinary chat is unaffected.
 */
export function withSkillContext(body: Record<string, unknown>): Record<string, unknown> {
  const messages = Array.isArray(body["messages"])
    ? (body["messages"] as Array<{ role?: string; content?: string }>)
    : [];
  const lastUser = [...messages].reverse().find((m) => m?.role === "user")?.content ?? "";
  const explicit = typeof body["skill"] === "string" ? (body["skill"] as string) : "";
  const slug = explicit || detectSkill(lastUser);
  if (!slug) return body;
  const prompt = skillSystemPrompt(slug);
  if (!prompt) return body;
  return { ...body, skill: slug, messages: [{ role: "system", content: prompt }, ...messages] };
}

export type SkillRun = AgentResult & { skill: string; library: SkillMeta | null };

/** Section of a skill body, by heading name. */
function section(body: string, heading: string): string {
  const start = body.indexOf(heading);
  if (start === -1) return "";
  const rest = body.slice(start + heading.length);
  const next = rest.search(/\n##\s/);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

/**
 * Deterministic answer from the skill itself, used only when no model route is reachable.
 * It is the real procedure, not an invented reply, and it says so.
 */
function localSkillAnswer(slug: string, inputs: string): string {
  const raw = rawSkill(slug);
  if (!raw) return "";
  const procedure = section(raw.skill, "## Procedure");
  const check = section(raw.skill, "## Verify before delivery");
  const lines = [
    `Skill: ${slug}. No model route is reachable right now, so this is the skill's own procedure, not a model answer.`,
  ];
  if (procedure) lines.push("", "Procedure:", procedure);
  if (slug === "passport-photo-crop") {
    const sizes = Object.entries(referenceFiles).find(([path]) =>
      path.endsWith("photo-sizes.json"),
    )?.[1];
    if (sizes) {
      try {
        const parsed = JSON.parse(sizes) as { countries?: Array<Record<string, unknown>> };
        const asked = inputs.toLowerCase();
        const row = (parsed.countries ?? []).find((c) => {
          const name = String(c["country"] ?? "").toLowerCase();
          const head = name.split(" (")[0] ?? name;
          return Boolean(head) && asked.includes(head);
        });
        if (row) {
          lines.push(
            "",
            `Photo spec on file for ${row["country"]}: ${row["width_mm"]}x${row["height_mm"]} mm, head rule ${row["head_rule"]}.`,
            `Source: ${row["source"]} · checked: ${row["checked_date"]}. Re-read the embassy page before printing.`,
          );
        }
      } catch {
        /* reference file unreadable: the procedure above still stands */
      }
    }
  }
  if (check) lines.push("", "Verify before delivery:", check);
  lines.push(
    "",
    "Send the document details and I will run this with a model route as soon as one answers.",
  );
  return lines.join("\n");
}

/** Run one skill task for real: skill contract + playbook in, model answer out. */
export async function runSkill(
  slug: string,
  inputs: string,
  preferredModel?: string,
): Promise<SkillRun> {
  const meta = SKILLS.find((skill) => skill.slug === slug) ?? null;
  const prompt = skillSystemPrompt(slug);
  if (!prompt) {
    return {
      skill: slug,
      library: null,
      provider: "none",
      model: "none",
      content: "",
      fallbackUsed: false,
      badge: "NONE",
      attempts: [`unknown skill ${slug}`],
    };
  }
  const references = Object.entries(referenceFiles)
    .map(([path, raw]) => `REFERENCE ${path.split("/").pop()}:\n${raw.slice(0, 3000)}`)
    .join("\n\n");
  const result = await runVisaAgentChat({
    systemPrompt: `${prompt}\n\n${references}`.slice(0, 16_000),
    userMessage: inputs,
    ...(preferredModel ? { preferredModel } : {}),
    temperature: 0.3,
    maxTokens: 2048,
  });
  if (!result.content) {
    const local = localSkillAnswer(slug, inputs);
    return {
      ...result,
      content: local,
      provider: "local",
      model: `skill:${slug}`,
      badge: "LOCAL",
      skill: slug,
      library: meta,
    };
  }
  return { ...result, skill: slug, library: meta };
}
