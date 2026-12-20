# PDF pages to images playbook

Use this procedure with the matching `skills/pdf-to-images/SKILL.md`. This playbook does not grant tools or replace the source document.

## Before you start
1. Confirm the task, client consent, destination/route where relevant, and the exact requested output.
2. Check the available tools and access. If the required tool is missing, use the skill fallback and say what was not completed.
3. Keep the original unchanged. Minimize personal data and do not copy it into logs or examples.

## Procedure
1. Check the PDF opens and page numbers exist.
2. Render only requested pages at the agreed DPI in PNG or JPEG.
3. Export separate files named by document and page number; do not overwrite the PDF.
4. If any input is missing or sources conflict, stop the affected step and mark it `TODO: verify`; add a `source` field.
5. Return only the format stated by the skill. Identify drafts, proposed plans, and fictional specimens clearly.
6. Ask the applicant to review all personal details. Stop before submission, payment, booking, OTP/CAPTCHA, or third-party contact.

## Recovery
- No PDF renderer/export tool is available.
- Page number is outside the document range.
- The PDF is encrypted, damaged, or too large for the tool.

## Completion check
- [ ] Every requested page was exported once.
- [ ] Image dimensions and format match the output record.
- [ ] Text and small marks remain visually readable at intended use size.
- [ ] The original PDF remains unchanged.
