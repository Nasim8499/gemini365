import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { planDocumentEdit } from "./doc-edit.server";

const schema = z.object({
  instruction: z.string().trim().min(1).max(2000),
  selectedId: z.string().max(80).nullable(),
  regions: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        page: z.number().int().min(1).max(500),
        text: z.string().max(600),
      }),
    )
    .min(1)
    .max(800),
});

/** Turns a chat instruction into exact add, update and delete steps for the open document. */
export const planDocEdit = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => planDocumentEdit(data));
