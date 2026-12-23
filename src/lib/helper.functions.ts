import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { answerVisitor, attachContact } from "./helper.server";

const askSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1500),
      }),
    )
    .min(1)
    .max(30),
});

export const askHelper = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    const parsed = askSchema.parse(d);
    if (parsed.messages[parsed.messages.length - 1]?.role !== "user")
      throw new Error("The last message must come from the visitor.");
    return parsed;
  })
  .handler(async ({ data }) => answerVisitor(data.messages));

const contactSchema = z.object({
  questionId: z.string().uuid(),
  name: z.string().trim().max(120),
  contact: z.string().trim().min(5).max(200),
  trap: z.string().max(200),
});

export const sendHelperContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => attachContact(data));
