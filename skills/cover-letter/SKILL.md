---
name: "cover-letter"
description: "Drafts a truthful cover letter that organizes the applicant’s own supplied facts."
when_to_use:
  - "An applicant requests a visa cover letter."
  - "A draft needs organization or plain-language editing."
  - "An application needs a summary of enclosed genuine documents."
inputs:
  - name: applicant_name
    type: "string, passport spelling"
  - name: destination_and_route
    type: "string, exact visa route"
  - name: purpose_and_dates
    type: "string, user-confirmed"
  - name: employment_or_study_facts
    type: "string, supplied evidence"
  - name: enclosures
    type: "list[string], genuine documents"
  - name: official_source
    type: "string, source for quoted rules"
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
  - "Required personal facts or route are missing."
  - "Evidence conflicts or cannot support a proposed statement."
  - "The user asks to hide a material fact or state a false claim."
---

# Visa application cover letter

**Tool required:** text editor; source browser when citing application instructions.
**If missing:** Return a fill-in outline and mark unsupported statements `TODO: verify`.

## Procedure
1. Confirm destination, route, purpose, dates, and applicant identity spelling.
2. Draft a short factual summary; link each claim to user evidence or omit it.
3. List enclosures exactly as supplied and leave signature for the applicant.

## Do not
- Do not invent funds, employment, studies, travel history, ties, approvals, or attachments.
- Do not claim eligibility, legal representation, or guaranteed outcome.
- Do not quote a visa rule without official source and checked date.

## Verify before delivery
- [ ] Applicant has checked every factual statement against original evidence.
- [ ] Enclosures are present and correctly named.
- [ ] Current rule claims include official source and date or `TODO: verify`.
- [ ] The applicant reviews and signs the final letter.
