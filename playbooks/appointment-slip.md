# Personal appointment reminder playbook

Use this procedure with the matching `skills/appointment-slip/SKILL.md`. This playbook does not grant tools or replace the source document.

## Before you start
1. Confirm the task, client consent, destination/route where relevant, and the exact requested output.
2. Check the available tools and access. If the required tool is missing, use the skill fallback and say what was not completed.
3. Keep the original unchanged. Minimize personal data and do not copy it into logs or examples.

## Procedure
1. Read only the appointment details shown in the genuine confirmation.
2. Create a plain personal reminder with the required disclaimer as the first line.
3. If asked to create a calendar event, show the details and ask the user to confirm before saving.
4. If any input is missing or sources conflict, stop the affected step and mark it `TODO: verify`; add a `source` field.
5. Return only the format stated by the skill. Identify drafts, proposed plans, and fictional specimens clearly.
6. Ask the applicant to review all personal details. Stop before submission, payment, booking, OTP/CAPTCHA, or third-party contact.

## Recovery
- No genuine confirmation is supplied.
- Date, time zone, or location is unreadable.
- The user requests a forged confirmation, barcode, QR code, or official layout.

## Completion check
- [ ] The source is a genuine user-provided confirmation.
- [ ] Date, time zone, and location match the source.
- [ ] The prominent personal-reminder disclaimer is present.
- [ ] No official mark, code, fabricated reference, or unapproved calendar action appears.
