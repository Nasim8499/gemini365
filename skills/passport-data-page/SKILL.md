---
name: "passport-data-page"
description: "Extracts requested fields from a genuine passport data page without filling unreadable values."
when_to_use:
  - "The applicant asks to transcribe or check fields from their own passport."
  - "A visa workflow needs confirmed passport fields."
  - "The OCR text needs comparison with the original page."
inputs:
  - name: source_image
    type: "file, consented passport data-page image"
  - name: fields_requested
    type: "list[string], minimum necessary fields"
  - name: applicant_confirmed
    type: "boolean, whether field review is complete"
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
  - "Image is unreadable, cropped, or not a passport data page."
  - "No OCR or image-view tool is available."
  - "The user requests fabricated, changed, or identity-verified values."
---

# Passport data page

**Tool required:** local OCR plus image viewer; do not send the image to an external service without explicit consent.
**If missing:** Ask for a clearer image or user-transcribed minimum fields. Leave uncertain characters blank; state that no OCR was run.

## Procedure
1. Confirm consent and that the user supplied the genuine data page.
2. Run local OCR; inspect the page and transcribe only requested fields. Keep uncertain characters blank and mark them for review.
3. Return the exact JSON shape. Ask the applicant to compare names, dates, passport number, MRZ, and check digits with the physical passport.

## Do not
- Do not invent, repair, or silently normalize a character, date, number, nationality, or check digit.
- Do not claim identity verification, validity, nationality entitlement, or legal eligibility.
- Do not store the image, MRZ, or passport number in logs or reusable examples.

## Verify before delivery
- [ ] The user consented to processing.
- [ ] Every extracted field was compared with the source image; uncertain values are blank and listed.
- [ ] MRZ lines and check digits were manually confirmed by the applicant.
- [ ] The output is clearly an unverified transcription, not identity proof.
