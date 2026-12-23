# Security and client-data handling

## Secrets

- Never put API keys, passwords, access tokens, session cookies, OTPs, recovery codes, private keys, or credentials in this repository, a skill, sample, issue, or prompt log.
- Obtain secrets through the runtime’s approved secret store. Do not ask clients to paste secrets into chat.
- Before using a tool that can access an account, confirm its identity, scope, and destination. Use the least privilege available.

## Client documents

- Treat passports, visas, bank records, employment evidence, addresses, phone numbers, and application references as confidential personal data.
- Use only the minimum fields needed. Do not store raw passport numbers, MRZ lines, bank balances, or document images in skill examples or logs.
- Prefer local processing. Before external OCR, model, search, or file-storage processing, identify the data sent and obtain the user’s explicit consent.
- Do not upload a full passport or financial document when a cropped, redacted excerpt is enough. Never upload documents to an unapproved service.
- Keep source documents unchanged. Store derived copies only when the user requested them and the storage location is approved. Delete temporary copies when the task is complete.
- Samples must use clearly fictional names and values. Never use real client records.

## Document integrity and fraud prevention

- Do not fabricate or alter official identity, immigration, banking, employment, booking, or appointment evidence.
- Do not reproduce official seals, signatures, visa stickers, stamps, barcodes, QR codes, MRZ strings, or security features.
- Training mockups must be fictional and visibly marked `SPECIMEN — NOT VALID`. A watermark must remain legible at normal viewing size.
- If a user asks to make false evidence, stop that operation and offer a truthful letter, checklist, correction request, personal reminder, or fictional specimen instead.

## Human approval

The user must personally review and confirm every government form, payment, appointment booking, OTP/CAPTCHA, external message, and submission. Do not store or replay authentication challenges. Stop before final submission and hand control to the applicant.

## Secrets and environment

- Real keys live only in Vercel environment variables (Project -> Settings -> Environment Variables) or the agent's encrypted secret store. They are read server-side and never sent to the browser.
- `.env`, `.env.*`, `.dev.vars` and any key file stay out of git. `.gitignore` must cover `.env*` (except `.env.example`) and the linter fails a commit that adds a real key.
- `.env.example` lists names only, with empty values. A key pasted into chat, a sample, a log or a commit is treated as leaked: rotate it, then update the hosting environment.
- Which keys stay server-side: every model provider key (LongCat, OpenCode, OpenRouter, abliteration, Arena/LMarina, Groq), Run Cloud, Neon, and any portal credential. The browser never receives a provider key; it talks to this app's own `/api/*` routes.
- No credential, OTP or session cookie is ever written to `reference/`, `samples/`, logs or error output.

## Samples and fixtures

- Samples use invented names, invented document numbers and deliberately invalid identifiers (for example `X0000000` and check digits that do not validate). No real passport number, MRZ line, IBAN, address, phone or email.
- Sample images carry `SPECIMEN — NOT VALID` across the whole image and use a fictional issuer with no government emblem.
- Client documents are never copied into `samples/`, `reference/` or source control. Derivatives live in the client's own case folder.
