---
name: "appointment-slip"
description: "Creates a personal reminder from a real appointment confirmation without imitating an official slip."
when_to_use:
  - "An applicant needs to organize a confirmed appointment."
  - "A user asks for an appointment-slip copy."
  - "An appointment message needs a personal calendar reminder."
inputs:
  - name: confirmation_source
    type: "file or text, genuine user-provided confirmation"
  - name: applicant_name
    type: "string, minimum necessary"
  - name: date_time
    type: "string with time zone if shown"
  - name: location
    type: "string, from confirmation"
  - name: reference
    type: "string, optional and masked"
outputs:
  - name: result
    type: "object, the skill-specific payload described in Procedure"
  - name: uncertain_items
    type: "list[string], anything not readable or not confirmed"
  - name: source
    type: "list[{title, url, checked_date}], every official page used; [] when nothing was live-checked"
  - name: checked_date
    type: "string, ISO date the official sources were read, or 'not live-verified'"
  - name: review_required
    type: "boolean, always true until the applicant confirms the extracted values"
failure_modes:
  - "No genuine confirmation is supplied."
  - "Date, time zone, or location is unreadable."
  - "The user requests a forged confirmation, barcode, QR code, or official layout."
---

# Personal appointment reminder

**Tool required:** local OCR/text editor; calendar tool only with user approval.
**If missing:** Provide a blank personal reminder template; direct the applicant to the official portal for confirmation.

## Procedure
1. Read only the appointment details shown in the genuine confirmation.
2. Create a plain personal reminder with the required disclaimer as the first line.
3. If asked to create a calendar event, show the details and ask the user to confirm before saving.

## Do not
- Do not fabricate a booking, reference number, QR code, barcode, payment, or confirmation.
- Do not copy logos, official design, seals, signatures, or portal screens.
- Do not claim the reminder replaces the official confirmation.

## Verify before delivery
- [ ] The source is a genuine user-provided confirmation.
- [ ] Date, time zone, and location match the source.
- [ ] The prominent personal-reminder disclaimer is present.
- [ ] No official mark, code, fabricated reference, or unapproved calendar action appears.
