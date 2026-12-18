export type AgentTab = "brain" | "tasks" | "personalize" | "skills" | "knowledge";
export type AgentSkill = { id: string; name: string; description: string; enabled: boolean };
export type KnowledgeItem = { id: string; title: string; content: string; createdAt: number };
export type AgentTask = { id: string; title: string; details: string; dueDate: string; status: "open" | "done"; createdAt: number };
export type AgentMessage = { id: string; role: "user" | "assistant"; content: string; createdAt: number };
export type AgentState = {
  personalization: { name: string; language: "bn" | "en"; responseStyle: "concise" | "detailed" | "step-by-step"; goals: string };
  skills: AgentSkill[];
  knowledge: KnowledgeItem[];
  tasks: AgentTask[];
  messages: AgentMessage[];
};

export const AGENT_STORAGE_KEY = "visahobe.agent-workspace.v1";

export function createAgentState(): AgentState {
  return {
    personalization: { name: "", language: "bn", responseStyle: "step-by-step", goals: "" },
    skills: [
      { id: "planning", name: "Task planning", description: "Turn a goal into clear, ordered steps.", enabled: true },
      { id: "summaries", name: "Document summaries", description: "Summarize user-provided notes without changing their facts.", enabled: true },
      { id: "checklists", name: "Checklist builder", description: "Create practical checklists from instructions you provide.", enabled: true },
    ],
    knowledge: [],
    tasks: [],
    messages: [],
  };
}

export function parseAgentState(value: string | null): AgentState {
  if (!value) return createAgentState();
  try {
    const parsed = JSON.parse(value) as Partial<AgentState>;
    const defaults = createAgentState();
    return {
      personalization: {
        name: typeof parsed.personalization?.name === "string" ? parsed.personalization.name.slice(0, 80) : defaults.personalization.name,
        language: parsed.personalization?.language === "en" ? "en" : "bn",
        responseStyle: ["concise", "detailed", "step-by-step"].includes(parsed.personalization?.responseStyle ?? "") ? parsed.personalization!.responseStyle! : defaults.personalization.responseStyle,
        goals: typeof parsed.personalization?.goals === "string" ? parsed.personalization.goals.slice(0, 1500) : defaults.personalization.goals,
      },
      skills: Array.isArray(parsed.skills) ? parsed.skills.filter(isSkill).slice(0, 40).map((item) => ({ ...item, name: item.name.slice(0, 60), description: item.description.slice(0, 400) })) : defaults.skills,
      knowledge: Array.isArray(parsed.knowledge) ? parsed.knowledge.filter(isKnowledge).slice(0, 100).map((item) => ({ ...item, title: item.title.slice(0, 100), content: item.content.slice(0, 5000) })) : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks.filter(isTask).slice(0, 250).map((item) => ({ ...item, title: item.title.slice(0, 120), details: item.details.slice(0, 1000) })) : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages.filter(isMessage).slice(-40).map((item) => ({ ...item, content: item.content.slice(0, 12000) })) : [],
    };
  } catch { return createAgentState(); }
}

function isSkill(value: unknown): value is AgentSkill {
  if (!value || typeof value !== "object") return false;
  const item = value as AgentSkill;
  return typeof item.id === "string" && typeof item.name === "string" && typeof item.description === "string" && typeof item.enabled === "boolean";
}
function isKnowledge(value: unknown): value is KnowledgeItem {
  if (!value || typeof value !== "object") return false;
  const item = value as KnowledgeItem;
  return typeof item.id === "string" && typeof item.title === "string" && typeof item.content === "string" && typeof item.createdAt === "number";
}
function isTask(value: unknown): value is AgentTask {
  if (!value || typeof value !== "object") return false;
  const item = value as AgentTask;
  return typeof item.id === "string" && typeof item.title === "string" && typeof item.details === "string" && typeof item.dueDate === "string" && (item.status === "open" || item.status === "done") && typeof item.createdAt === "number";
}
function isMessage(value: unknown): value is AgentMessage {
  if (!value || typeof value !== "object") return false;
  const item = value as AgentMessage;
  return typeof item.id === "string" && (item.role === "user" || item.role === "assistant") && typeof item.content === "string" && typeof item.createdAt === "number";
}

export async function askAgent(
  apiKey: string,
  messages: AgentMessage[],
  system: string,
  options?: { baseUrl?: string | undefined; modelId?: string | undefined }
) {
  const base = (options?.baseUrl ?? "").trim().replace(/\/+$/, "") || "https://coarena.ai/api/v1";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey.trim()) headers["Authorization"] = `Bearer ${apiKey.trim()}`;

  let model = (options?.modelId ?? "").trim();
  if (!model) {
    const available = await fetch(`${base}/models`, {
      headers: apiKey.trim() ? { Authorization: `Bearer ${apiKey.trim()}` } : {},
    });
    if (!available.ok) throw new Error(`Could not load Coarena models (${available.status}).`);
    const payload = await available.json();
    model = Array.isArray(payload?.data) ? payload.data.find((item: any) => /free/i.test(String(item?.id)))?.id : "";
    if (!model) throw new Error("No model clearly marked free is available for this Coarena key; select one in Settings.");
  }

  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ model, temperature: 0.3, messages: [{ role: "system", content: system }, ...messages.map(({ role, content }) => ({ role, content }))] }),
  });
  if (!response.ok) throw new Error(`Coarena request failed (${response.status}).`);
  const result = await response.json();
  const answer = result?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("The assistant returned an empty response.");
  return answer.trim().slice(0, 12000);
}
