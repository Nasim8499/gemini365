# Passport data page playbook

Use this procedure with the matching `skills/passport-data-page/SKILL.md`. This playbook does not grant tools or replace the source document.

## Before you start
1. Confirm the task, client consent, destination/route where relevant, and the exact requested output.
2. Check the available tools and access. If the required tool is missing, use the skill fallback and say what was not completed.
3. Keep the original unchanged. Minimize personal data and do not copy it into logs or examples.

## Procedure
1. Confirm consent and that the user supplied the genuine data page.
2. Run local OCR; inspect the page and transcribe only requested fields. Keep uncertain characters blank and mark them for review.
3. Return the exact JSON shape. Ask the applicant to compare names, dates, passport number, MRZ, and check digits with the physical passport.
4. If any input is missing or sources conflict, stop the affected step and mark it `TODO: verify`; add a `source` field.
5. Return only the format stated by the skill. Identify drafts, proposed plans, and fictional specimens clearly.
6. Ask the applicant to review all personal details. Stop before submission, payment, booking, OTP/CAPTCHA, or third-party contact.

## Recovery
- Image is unreadable, cropped, or not a passport data page.
- No OCR or image-view tool is available.
- The user requests fabricated, changed, or identity-verified values.

## Completion check
- [ ] The user consented to processing.
- [ ] Every extracted field was compared with the source image; uncertain values are blank and listed.
- [ ] MRZ lines and check digits were manually confirmed by the applicant.
- [ ] The output is clearly an unverified transcription, not identity proof.
