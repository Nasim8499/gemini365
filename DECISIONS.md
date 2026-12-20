# Decisions and open questions

Date: 2026-12-20

## Decisions

1. **Safety over realism for official-looking documents.** Passport/visa replicas, bank-statement lookalikes, fabricated appointments, seals, and stamps can be used as false evidence. Their skills therefore support truthful extraction, personal-use reminders, or visibly fictional specimens only.
2. **No invented immigration facts.** Country-specific requirements, fees, dates, and processing times need current official sources. Without them, the output uses `TODO: verify` and a `source` field.
3. **Tool declarations are mandatory.** Each skill names the required tool, an explicit fallback, typed inputs, exact output shape, failure modes, and a final delivery checklist. A missing tool never produces a claim of completed work.
4. **English and plain-language audience.** Skills use short English instructions for applicants and agency staff. Provider-specific agent syntax is not embedded in the skill bodies.
5. **Portable installation.** Keep one canonical `skills/` tree. Install by copying or linking the desired folders into each runtime’s supported skill location; do not maintain duplicate skill copies here.
6. **Existing app preserved.** This repository already contains the VisaHOBe web application. The new root documentation describes the skills library while application files remain intact.
7. **No external runtime dependency is assumed.** A skill file cannot create an API connection, credentials, or browser access. Runtime tool availability must be checked each time.

## Open questions

- None block this version. Agency-specific retention schedules, approved vendors, and a named privacy contact should be added by the agency before client deployment.
- Country/route checklists remain intentionally empty until a reviewer checks the relevant official source and records the verification date.