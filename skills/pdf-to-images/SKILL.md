---
name: "pdf-to-images"
description: "Converts user-provided PDF pages into image files while preserving page content."
when_to_use:
  - "The user needs PDF pages as PNG or JPEG files."
  - "An image workflow requires one or more PDF pages."
  - "The user needs a preview or page-by-page export."
inputs:
  - name: pdf_file
    type: "file, user-provided PDF"
  - name: pages
    type: "list[integer], one-based page numbers"
  - name: format
    type: "enum, PNG or JPEG"
  - name: dpi
    type: "integer, requested resolution"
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
  - "No PDF renderer/export tool is available."
  - "Page number is outside the document range."
  - "The PDF is encrypted, damaged, or too large for the tool."
---

# PDF pages to images

**Tool required:** PDF renderer with image export; state the chosen DPI and format.
**If missing:** Give instructions to export using a local PDF reader and state that no image files were created.

## Procedure
1. Check the PDF opens and page numbers exist.
2. Render only requested pages at the agreed DPI in PNG or JPEG.
3. Export separate files named by document and page number; do not overwrite the PDF.

## Do not
- Do not edit, redact, or add content during conversion.
- Do not claim OCR, authenticity, or legal compliance from rendering.
- Do not upload a confidential PDF to a third party without consent.

## Verify before delivery
- [ ] Every requested page was exported once.
- [ ] Image dimensions and format match the output record.
- [ ] Text and small marks remain visually readable at intended use size.
- [ ] The original PDF remains unchanged.
