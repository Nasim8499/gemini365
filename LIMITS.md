# Limits and verification record

## Verified in this repository

- The app contains browser-side PDF/image ingestion and local OCR utilities. Their behavior is not equivalent to identity verification.
- The app contains a passport field suggestion parser. Its output requires user comparison against the physical document.
- The app contains an 11-country portal directory labelled as navigation only. The portal pages and visa requirements were not live-verified by this skills library.
- No repository evidence establishes a live Google Drive connection, a remote cloud browser, or live access to government application systems.
- This library’s skills are written procedures. They do not themselves grant tools, internet access, credentials, model capabilities, or permission to take consequential actions.

## Unverified or variable information

Visa rules, fees, appointment availability, processing times, photo dimensions, document specifications, portal URLs, model features, and accepted file formats may change. The agent must check a current official source for the applicant’s route and nationality. If no source can be checked, write `TODO: verify`, add `source:`, and label the item `not live-verified`.

## Tool limits and fallbacks

- No image tool: do not invent an image or silently skip processing. Give manual crop/edit instructions and label any design as a draft.
- No OCR/PDF tool: ask for a clear image or user-transcribed fields; leave uncertain characters blank for confirmation.
- No official-source browsing: do not present a checklist as current. Give a source directory or ask the user to provide official source text and its checked date.
- No file writer/exporter: return plain text or structured JSON and say that no downloadable file was created.
- No authenticated portal integration: do not claim a booking, submission, payment, upload, or status check occurred.
- No supported image preview or edit tool: describe the planned changes; do not claim the file was edited.

## Reliability notes

Small print, low-resolution scans, glare, stamps over text, MRZ characters (`0/O`, `1/I`, `8/B`), check digits, translated names, and image-model text are error-prone. OCR confidence is not proof. Image generation can distort text, numbers, faces, logos, seals, and codes. Always compare against the original and the relevant official instructions.

## Scope

The library is operational guidance, not legal advice, identity proof, a visa decision, or a guarantee of acceptance. Do not infer eligibility or approval.