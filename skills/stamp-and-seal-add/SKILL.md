---
name: "stamp-and-seal-add"
description: "Adds only a clearly identified agency label and refuses official-looking stamps or seals."
when_to_use:
  - "An agency needs its own non-government branding on a letter."
  - "A user asks for a stamp or seal on an immigration document."
  - "A document needs a plain agency-copy or draft label."
inputs:
  - name: document
    type: "file, user-provided document"
  - name: agency_name
    type: "string, verified agency name"
  - name: mark_text
    type: "string, plain non-official label"
  - name: consent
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
  - "The requested mark imitates a government, bank, employer, notary, or other authority."
  - "The user lacks authority to use the agency mark."
  - "No document editor is available."
---

# Non-official agency mark

**Tool required:** document/image editor; use ordinary text only for an agency-owned, non-official mark.
**If missing:** Return safe text placement instructions; do not create or claim an edited file.

## Procedure
1. Identify who owns the requested mark and confirm the user may use it.
2. If it is an official seal, stamp, signature, or authority mark, do not add it; offer a plain `AGENCY COPY` or `DRAFT` label instead.
3. Use a simple text mark that names the agency and cannot be confused with an official approval.

## Do not
- Do not add, copy, trace, or imitate an official seal, stamp, signature, embossing, or approval mark.
- Do not place a mark to imply acceptance, certification, notarization, or government review.
- Do not obscure existing content.

## Verify before delivery
- [ ] The user authorized the agency name and mark.
- [ ] The mark is visibly non-official and does not claim certification or approval.
- [ ] No authority seal, stamp, signature, or existing content was changed.
- [ ] The edited copy is clearly distinguished from the original.
