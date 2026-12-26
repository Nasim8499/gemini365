# Chat as the workbench command surface — plan

**Purpose of the chat:** one command bar for the whole workbench. Anything you can do with a
click, you can type — and it happens immediately, visibly, on the part of the workbench you mean,
not only on the open document. Typing is a shortcut for the UI, never a second, weaker app.

Gemini-style means three things: **any command** (not a fixed list of sentences), **real time**
(the effect lands while you watch, with the steps shown), and **workbench-wide** (panels, pages,
tools, exports and the 12 skills — not just text inside a page).

---

## 1. What exists today (verified in the code)

- `handlePrompt` in `src/components/VisaHobeApp.tsx` is the single entry point for every typed
  command.
- It dispatches with regular expressions, in this order:
  drawer keywords (`drive` / `gbp` / `browser` / `skills`) → plain chat when no document is open →
  visa-topic chat → `undo` / `redo` / `re-detect` / `reset` / `export` → uppercase / lowercase →
  `remove <text>` → `replace <x> with <y>` → AI region edits → plain chat.
- Everything after the `if (!doc)` branch is document-scoped. With no file open the chat can only
  answer, it cannot act.
- Feedback is a single `say()` line plus one shared `busy` string and the `editPhase` rail
  (`read → plan → apply → done`, `src/lib/edit-fx.ts`).
- The 12 skills are live at `/api/skills/library`, but reachable only through the side drawer or by
  naming a task in prose.

**Gaps this plan closes**

1. Commands cannot drive panels, settings, tools, navigation or exports — only document text.
2. Matching is regex-first, so a reasonable rephrasing ("caps on page 2", "take me to the last
   page") misses silently and falls through to an AI answer.
3. There is no visible plan of what a command will do, and no per-step feedback for multi-step ones.
4. Destructive bulk actions run with no confirmation.
5. Adding a command means editing a 2,000-line component.

---

## 2. Target design

### 2.1 One registry, not one long function

New `src/lib/commands.ts` — a typed, pure registry in the same style as `src/lib/regions.ts`:

```ts
type Scope = "workbench" | "document" | "page" | "selection";

type Command = {
  id: string;                                  // "page.next", "doc.uppercase"
  scope: Scope;
  match: (text: string) => Args | null;         // returns parsed args, or null
  run: (args: Args, ctx: CommandContext) => Result;
  confirm?: (args: Args) => string | null;      // non-null = ask before running
};
```

`handlePrompt` becomes a short resolver:

```
exact command → registry match → AI document edit → chat answer
```

The existing regexes are ported into registry entries first, unchanged in behaviour. Nothing about
the AI path or the chat path changes in phase 1.

### 2.2 The context object

`VisaHobeApp` already owns every handler the commands need. It passes a small `CommandContext`:

| field | wraps today's handler |
| --- | --- |
| `openDrawer`, `openPanel` | `setDrawer`, `setAgentOpen`, `setLaunchOpen`, `setSettingsOpen` |
| `setTool`, `goHome`, `newFile` | existing setters |
| `setPageIdx`, `pageCount`, `currentPage` | existing page state |
| `commit`, `undo`, `redo` | existing document edit stack |
| `exportDoc`, `say`, `detect` | existing helpers |
| `runSkill` | `POST /api/skills/library` |

No new state, no new network calls, no server work. This keeps the change reviewable.

### 2.3 Real time, visible

Every command runs synchronously on the existing rail: the command name is shown, then
`read → plan → apply → done` for anything touching more than one region. Multi-step commands emit
one `say()` line per step with a tick, so "uppercase on all pages" reports each page as it lands.
Single-step commands (navigate, next page) complete instantly with no rail — speed is the feedback.

### 2.4 Scope resolution

Default scope is the page on screen. Explicit words override it:

- `page 3` / `last page` / `first page`
- `all pages` / `whole document` / `every page`
- `selection` / `this region`
- `everywhere` → workbench-level command

### 2.5 Undo and confirmation

- One history entry per command (already true for `commit`).
- `undo` after a command reverts exactly that command.
- Confirmation only where a mistake is expensive: reset document, clear more than 10 regions,
  export all pages.

---

## 3. Command catalogue — v1

| Group | Commands |
| --- | --- |
| Navigate | open Drive / Business profile / Browser / Skills / Agent / Launch / Settings, go home, new file |
| Page | next page, previous page, go to page N, first page, last page |
| Tools | select, restyle, resize, erase, draw box |
| Text | uppercase, lowercase, capitalise, `replace X with Y`, `remove X` |
| Document | reset page, reset document, re-detect page, re-detect document |
| Export | export PDF, export PNG, export pages 1–3 |
| Skills | run any of the 12 by name with inputs ("passport photo crop for Canada") |
| Ask | everything else — document edit via the AI path, or a visa answer |

Ambiguity rule: if a phrase matches a command's group but not its arguments, the chat asks one
short question ("Which page — 2 or all of them?") instead of guessing or falling through.

---

## 4. Phases

**Phase 1 — registry and context (no behaviour change).**
Move the existing regexes into `src/lib/commands.ts`; `handlePrompt` resolves through it.
Add `src/lib/commands.test.ts` covering every ported command.
*Done when:* all current commands behave identically and the new tests pass.

**Phase 2 — scope and confirmation.**
Page targeting, all-pages targeting, selection targeting, confirm-before-destructive.
*Done when:* "uppercase on page 2" changes only page 2, and reset asks first.

**Phase 3 — workbench commands.**
Navigation, tools, settings, exports, and skill runs with typed inputs.
*Done when:* every drawer and panel can be opened from the chat, and a skill runs from one sentence.

**Phase 4 — command log.**
The last five executed commands under the composer, click to re-run.
*Done when:* a re-run reproduces the same result without retyping.

---

## 5. Guardrails (unchanged)

- The fabrication block stays first: no invented approvals, stamps, bank data or identity facts.
- No command bypasses the confirmation step for destructive or bulk work.
- The chat never claims an edit it did not apply — every command reports what actually changed.
- Client-side only; no new endpoints, no keys, no server behaviour change.
