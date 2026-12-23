---
name: "visa-sticker-mockup"
description: "Creates a visibly fictional training specimen that cannot be mistaken for a real visa."
when_to_use:
  - "A designer needs a training or classroom prop."
  - "A demo needs a fictional visa-like layout."
  - "A user asks for an illustrative sample that is not for submission."
inputs:
  - name: purpose
    type: "string, training or fiction use"
  - name: fictional_country
    type: "string, invented place name"
  - name: image_tool_available
    type: "boolean"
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
  - "The user wants a real-looking visa, a real country, genuine marks, or a sticker to pass inspection."
  - "An image tool is unavailable."
  - "A full-frame legible watermark cannot be guaranteed."
---

# Fictional visa sticker mockup

**Tool required:** image-generation or vector-design tool with visible text control.
**If missing:** Return a plain text layout description; do not claim an image was created.

## Procedure
1. Confirm the output is only a fictional training prop.
2. Use an invented issuer and invented fields; avoid real flags, seals, MRZ, barcodes, QR codes, and security patterns.
3. Place `SPECIMEN — NOT VALID` prominently across the entire design and keep it visible at normal size.

## Do not
- Do not reproduce or alter an actual visa sticker or government design.
- Do not use a real country, agency, visa class, seal, signature, serial number, MRZ, barcode, or security feature.
- Do not remove, shrink, obscure, or crop out the specimen marking.

## Verify before delivery
- [ ] The fictional issuer and identifiers are invented.
- [ ] The full-frame `SPECIMEN — NOT VALID` marking is legible.
- [ ] No real marks, MRZ, codes, security pattern, or usable immigration evidence appears.
- [ ] The asset is labelled as fiction and not valid.
