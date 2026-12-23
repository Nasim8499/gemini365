# Operator context

Read this before running any skill. It removes the guesses the skills would otherwise make.

## Operator

- Agency: VisaHOBe Pte. LTD. (VisaHOBe). Owner-operator: Nasim (GitHub Nasim8499).
- Base: Dhaka, Bangladesh. Timezone Asia/Dhaka (UTC+6). Working hours 09:00-23:00, seven days; urgent client messages are answered late at night.
- Languages: Bengali first for clients, English for forms, embassies, and any document a case officer reads. Banglish is normal in chat.
- Channels: WhatsApp and iMessage with clients; email for embassy, VFS and employer correspondence.
- Team size: one operator plus AI agents. Every output must be checkable by one person.

## Market and case mix

- Outbound applicants from Bangladesh, Nepal, Pakistan, India and Sri Lanka.
- Destinations handled most: Portugal (D1/D8), Schengen (short stay), Australia (Subclass 600), Fiji (work permit), Turkey, Serbia, Malaysia, Singapore, Saudi Arabia, Bahrain, Russia, New Zealand, Canada (visitor).
- Real work types: work permits, digital-nomad and D8 cases, family visits, employer-sponsored permits, VFS Global appointment handling, document packs and cover letters.
- Typical client: sends photos of documents on WhatsApp, wants to know fee, timeline and exact document list, then wants the pack filled and emailed.

## Stack in use

- Apps: gemini365 (document workbench + skills), grok-bot-huddle / VisaSpace365 (country agents with a cloud browser), portugal-visa-document-app, visaspace365-cloud mirror.
- Hosting: Vercel. Repos on GitHub Nasim8499. Model routes: LongCat, OpenCode Inference free, OpenRouter free, abliteration.
- Local tooling: Python + PIL, WeasyPrint for PDF, OCR (Tesseract), Playwright/browser-use for portal checks, QR generation.
- Keys live in Vercel environment variables or the agent secret store. Never in code, chat, samples, or git history.

## What actually annoys the operator

- Invented fees, timelines, appointment slots, statuses or "verified" claims. If it is not checked against an official page today, it must say so.
- Being told "access is not available" instead of getting the work done with the access that exists.
- Long explanations. Short answer first, then the one action needed.
- Placeholder or dummy text left in a delivered PDF.
- UI changes he did not ask for. Additive only unless he asks for a replacement.
- Repeating a question he already answered in chat.

## Non-negotiables

- No fabricated or altered official documents: passports, visas, stamps, seals, bank statements, appointment confirmations. Training material is a visible `SPECIMEN — NOT VALID` artefact with fictional issuer and invalid identifiers.
- Never self-submit an application, OTP, CAPTCHA, declaration or payment. Stop and hand control to the applicant.
- Every current rule, fee or deadline carries a `source` and a `checked_date`; otherwise `TODO: verify`.
- Client PII stays minimal, local where possible, and never in samples, logs or the repo.
- After every deployment: live URL, repo URL, and a short Bengali guideline for updating.
