# VisaHOBe Visa Operations Skills

A portable library of 12 task skills for visa-agency workflows. Each skill has typed inputs, a fixed output shape, tool requirements and fallbacks, a step-by-step playbook, a sample pair, and a delivery checklist. Skills do not provide tools, legal advice, live government access, or permission to submit an application.

## Install

Copy the canonical `skills/` folders into the project-level skills directory used by your agent:

```sh
# Gemini CLI
mkdir -p .gemini/skills && cp -R skills/. .gemini/skills/

# Cursor
mkdir -p .cursor/skills && cp -R skills/. .cursor/skills/

# Claude Code
mkdir -p .claude/skills && cp -R skills/. .claude/skills/
```

Restart or refresh the agent if it does not discover new skills. Give it the matching skill folder and `playbooks/<task>.md`. Confirm that the runtime actually has the named tools; follow the skill’s fallback when a tool is missing.

## 60-second quickstart

1. Install the skill folders with the command for your agent above.
2. Provide a specific task and the required input fields. Example: “Use `document-checklist`. Destination: Canada. Route: [exact route]. Nationality: [passport nationality]. Use current official sources and show the checked date.”
3. The agent checks its tools, follows the numbered procedure, returns the defined format, and runs the final checklist. If it cannot access an official source, it must mark the item `TODO: verify` and include a `source` field.

## Available tasks

`passport-data-page` · `visa-sticker-mockup` · `passport-photo-crop` · `document-scan-edit` · `stamp-and-seal-add` · `pdf-to-images` · `itinerary-letter` · `invitation-letter` · `cover-letter` · `bank-statement-lookalike` · `document-checklist` · `appointment-slip`.

## Files

- `BEHAVIOR.md` — response and document-integrity contract.
- `DECISIONS.md` — scope choices and open questions.
- `LIMITS.md` — verified repository capabilities and known reliability limits.
- `SECURITY.md` — secret handling, client data, and human approval.
- `skills/<task>/SKILL.md` — agent instructions in portable YAML-frontmatter format.
- `playbooks/<task>.md` — human-readable operational procedure.
- `reference/*.json` — structured tool and document-integrity data.
- `samples/<task>/` — sanitized input and expected output pairs.

## Safety and accuracy

Official-looking passports, visas, bank records, stamps, seals, and appointment confirmations must not be fabricated or altered. The mockup skill produces fictional training specimens only, with a prominent `SPECIMEN — NOT VALID` mark. Use original evidence and verify every name, date, MRZ character, check digit, and amount before delivery. Visa rules, fees, deadlines, and processing times require a current official source and checked date; otherwise the skill must say `TODO: verify`.

Read `BEHAVIOR.md`, `LIMITS.md`, and `SECURITY.md` before client use. Do not put client documents or secrets in samples or source control.

## This repository also contains the VisaHOBe application

The web app remains in `src/`; its app-specific documentation is in `docs/source/README.md`. Run it locally with `npm install` and `npm run dev`. This skills library is separate from app runtime integrations: installing a skill does not connect Google Drive, a government portal, or a model provider.