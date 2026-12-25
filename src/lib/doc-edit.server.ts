import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { sanitizePlan, type EditPlan, type PlanRegion } from "./doc-edit";

export type PlanResult = { ok: true; plan: EditPlan } | { ok: false; reason: "credits" | "busy" | "failed" };

const INSTRUCTIONS = `You are VisaMOTion's document editing planner. The user has an image or PDF open in an editor. "lines" lists every text line detected in it (id, page, text). The user writes in Bangla, Banglish or English.

Decide the intent
- "edit": the user wants text in the open document changed, corrected, translated, rewritten, removed or added.
- "chat": anything else (a question, advice, a greeting). Then operations must be [].

Operations for "edit" (use only ids from "lines")
- update: regionId = the line to change, text = the complete new text of that line.
- delete: regionId = the line to remove, text = "".
- add: regionId = the existing line the new line goes directly below, text = the new line.

Rules
- Change only what was asked. Inside an updated line keep every other word, number, spacing and punctuation exactly as it is.
- Use the wording and values the user gave. Never make up a name, number, date, amount, address or approval the user did not supply; when a needed value is missing, return no operation and ask for it in "reply".
- When "selectedLineId" is set, words like "this", "eta", "এটা" mean that line.
- A request that names text, a label or a position ("second line", "the phone number", "নাম") must be matched to the right line; if several lines match and the request is ambiguous, apply to all only when the user said "all", otherwise ask.
- If nothing in "lines" matches, return no operation and say what you could not find.
- "reply": one or two short sentences in Bangla describing what you did or what you still need.`;

export async function planDocumentEdit(input: {
  instruction: string;
  regions: PlanRegion[];
  selectedId: string | null;
}): Promise<PlanResult> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: INSTRUCTIONS,
      reasoning: { effort: "low" },
      input: [
        {
          role: "user",
          content: JSON.stringify({
            request: input.instruction,
            selectedLineId: input.selectedId,
            lines: input.regions,
          }),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "document_edit_plan",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["intent", "reply", "operations"],
            properties: {
              intent: { type: "string", enum: ["edit", "chat"] },
              reply: { type: "string" },
              operations: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["type", "regionId", "text"],
                  properties: {
                    type: { type: "string", enum: ["update", "delete", "add"] },
                    regionId: { type: "string" },
                    text: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    });
    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.completed") completed = true;
    }
    if (!completed) return { ok: false, reason: "failed" };
    const plan = sanitizePlan(JSON.parse(text), new Set(input.regions.map((r) => r.id)));
    return plan ? { ok: true, plan } : { ok: false, reason: "failed" };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("doc-edit planner", error.code, error.httpStatus, error.ids);
      if (error.httpStatus === 402) return { ok: false, reason: "credits" };
      if (error.httpStatus === 429) return { ok: false, reason: "busy" };
    } else console.error("doc-edit planner", error);
    return { ok: false, reason: "failed" };
  }
}
