---
name: "document-checklist"
description: "Builds a route-specific checklist only from current official sources or supplied official text."
when_to_use:
  - "An applicant requests a document list for a visa route."
  - "An agency needs to organize evidence by applicant and sponsor."
  - "An existing checklist needs a date and source audit."
inputs:
  - name: destination
    type: "string"
  - name: visa_route
    type: "string, exact category"
  - name: nationality
    type: "string, applicant passport nationality"
  - name: travel_or_start_date
    type: "string or null"
  - name: official_sources
    type: "list[object], URL, title, checked date, source text"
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
  - "Destination, route, or nationality is missing."
  - "No official source is available or source is stale."
  - "Sources disagree or do not cover the applicant’s case."
---

# Visa document checklist

**Tool required:** official government/embassy browser; optional document organizer.
**If missing:** Ask for missing route details or return a blank template with requirements marked `TODO: verify` and a `source` field.

## Procedure
1. Confirm destination, exact route, applicant nationality, and relevant dates.
2. Find the current official authority instructions for that route; record page title, URL, and date checked.
3. Separate applicant, sponsor, and conditional items; quote no unsupported requirement.

## Do not
- Do not infer requirements from a different route, nationality, forum, agency, or old checklist.
- Do not invent fees, deadlines, translations, attestation, processing times, or document validity.
- Do not label a list verified unless its official source was actually opened and checked.

## Verify before delivery
- [ ] Route and nationality match the source.
- [ ] Each requirement has a source URL and checked date.
- [ ] Conflicts and unknowns are marked `TODO: verify`.
- [ ] The applicant verifies the latest official instructions before submission.
