---
name: "passport-photo-crop"
description: "Crops a genuine applicant photo to specifications from a current official source."
when_to_use:
  - "The applicant needs a photo cropped for a named application route."
  - "A supplied photo needs framing or background review."
  - "The source image must be checked against official photo instructions."
inputs:
  - name: source_image
    type: "file, applicant photo with consent"
  - name: destination
    type: "string, country or authority"
  - name: route
    type: "string, exact visa or passport route"
  - name: photo_spec_source
    type: "object, official URL and checked date"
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
  - "No official dimensions/source are provided or live-checkable."
  - "Image quality, face position, lighting, or background cannot be assessed."
  - "A request asks to alter facial features or create a different identity."
---

# Passport photo crop

**Tool required:** image viewer and crop/export tool; official-source browser for current specifications.
**If missing:** Do not guess dimensions. Return `status: "TODO: verify"` with an empty source field and direct the user to the official photo guide.

## Procedure
1. Identify destination, exact route, and official photo specification. Record the source URL and date checked.
2. Measure the original image and crop only framing/background if requested; preserve face shape, skin tone, expression, and identifying marks.
3. Export a separate copy at the required pixel dimensions and report the exact dimensions and source.

## Do not
- Do not use remembered or third-party dimensions as current rules.
- Do not retouch facial features, remove distinguishing marks, composite a face, or change identity.
- Do not claim acceptance by an embassy or portal.

## Verify before delivery
- [ ] Country and route match the cited official photo instruction.
- [ ] Pixel and print dimensions are verified against the dated source.
- [ ] Face and identifying features remain unchanged.
- [ ] The output image opens and its dimensions match the report.
