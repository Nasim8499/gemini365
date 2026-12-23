---
name: "document-scan-edit"
description: "Improves scan readability without changing the evidence or its factual content."
when_to_use:
  - "A genuine document scan is tilted, dim, or hard to read."
  - "The user asks for crop, rotation, or contrast cleanup."
  - "A scan needs conversion to a readable copy."
inputs:
  - name: source_file
    type: "file, user-provided image or PDF"
  - name: cleanup_operations
    type: "list[string], crop, rotate, brightness, contrast"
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
  - "No scan/edit tool is available."
  - "The file contains protected or unreadable details."
  - "The request would remove, replace, conceal, or fabricate evidence."
---

# Document scan cleanup

**Tool required:** image/PDF viewer and non-destructive crop/rotate/contrast editor.
**If missing:** Give step-by-step manual scan settings and report that no output file was edited.

## Procedure
1. Confirm permission and preserve an unchanged original.
2. Apply only requested geometric or tonal cleanup; do not paint over content.
3. Save a separate copy and report the exact operations performed.

## Do not
- Do not alter words, dates, numbers, signatures, stamps, seals, MRZ, QR/barcodes, or financial entries.
- Do not remove blemishes that are document content or hide a fact.
- Do not describe enhanced legibility as proof of authenticity.

## Verify before delivery
- [ ] The original file remains unchanged.
- [ ] No factual content was replaced, removed, or synthesized.
- [ ] The edited copy opens and is legible at normal size.
- [ ] The output notes each operation and is labelled a cleaned copy.
