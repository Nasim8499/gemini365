# Limits and verification record

**The outputs of this library are mockups, drafts, summaries and checklists — never a government document, visa, appointment or approval.** Nothing here is legal advice or an identity check.

## Verified in this repository

| Area | What is actually true |
|---|---|
| PDF/image ingestion | Browser-side ingestion and local OCR utilities exist. Not identity verification. |
| Passport field parser | Suggests fields from OCR text. Requires comparison with the physical page. |
| Portal directory | 11-country navigation list. Pages and rules were not live-verified by this library. |
| Cloud browser | No repository evidence of a remote cloud browser or live government-system access. |
| Skills | Written procedures. They do not grant tools, internet, credentials, models or permission to act. |

## Symptom → workaround

| Symptom | Workaround |
|---|---|
| No image tool available | Do not invent an image. Give manual crop/edit steps and label the design a draft. |
| No OCR/PDF tool available | Ask for a clearer image or user-transcribed fields; leave uncertain characters blank. |
| No official-source browsing | Do not present a checklist as current. Give the official source directory, or ask for page text plus checked date. |
| No file writer/exporter | Return plain text or JSON and say no downloadable file was created. |
| No authenticated portal integration | Never claim a booking, submission, payment, upload or status check happened. |
| Image-model text breaks after 2-3 edit passes | Generate the text layer once, then place it as a single overlay. Re-rendering text repeatedly is where letters and digits corrupt. |
| Small print, glare, stamps over text | Re-shoot at higher resolution, flat light. Mark `0/O`, `1/I`, `8/B` and check digits as uncertain. |
| Translated name differs from passport | Use the passport spelling in every form; note the transliteration separately. |
| Photo spec unknown for the destination | Read `reference/photo-sizes.json`; if the row is missing or older than the embassy page, mark `TODO: verify`. |
| Portal URL redirects to a different site | Stop. Do not fill forms. Confirm the new official address first. |
| OTP, CAPTCHA, declaration or payment | Stop and hand control to the applicant. Never automated. |

## Unverified or variable information

Visa rules, fees, appointment availability, processing times, photo dimensions, document specifications, portal URLs, model features and accepted file formats change. Check a current official source for the applicant's route and nationality. Without one, write `TODO: verify`, add `source:`, and label the item `not live-verified`.

## Reliability notes

OCR confidence is not proof. Image generation can distort text, numbers, faces, logos, seals and codes. Always compare against the original and the relevant official instructions.

## Scope

Operational guidance, not legal advice, identity proof, a visa decision, or a guarantee of acceptance. Do not infer eligibility or approval.
