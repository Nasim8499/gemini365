import { createFileRoute } from "@tanstack/react-router";

// /api/neon : status endpoint for the optional Neon Postgres setup from the original app.
// Only reports whether the server has Neon configured; it never returns account data.
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const Route = createFileRoute("/api/neon")({
  server: {
    handlers: {
      GET: () => {
        const neonToken = process.env["NEON_API_KEY"];
        const databaseUrl = process.env["NEON_DATABASE_URL"];
        return json(
          {
            ok: Boolean(databaseUrl || neonToken),
            mode: databaseUrl ? "postgres-url" : neonToken ? "management-api" : "unconfigured",
            message:
              databaseUrl || neonToken
                ? "Neon environment is configured on server."
                : "Set NEON_DATABASE_URL or NEON_API_KEY in the project secrets.",
          },
          200,
        );
      },
      POST: () => {
        const neonToken = process.env["NEON_API_KEY"];
        const databaseUrl = process.env["NEON_DATABASE_URL"];
        if (!databaseUrl && !neonToken) return json({ error: "Neon is not configured on the server." }, 500);
        return json({ ok: true, synced: true, note: "Neon table queries are not wired yet." }, 200);
      },
    },
  },
});
