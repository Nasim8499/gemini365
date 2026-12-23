---
name: "invitation-letter"
description: "Drafts an invitation letter using only facts confirmed by the host and applicant."
when_to_use:
  - "A host asks for an invitation letter draft."
  - "An applicant needs a host letter for a visa file."
  - "A supplied letter needs clarity or translation."
inputs:
  - name: host_name_and_status
    type: "string, host-provided facts"
  - name: guest_name
    type: "string, passport spelling"
  - name: visit_purpose
    type: "string"
  - name: visit_dates
    type: "object, agreed dates"
  - name: stay_and_costs
    type: "string, explicit responsibility"
  - name: source
    type: "string, supporting evidence or official requirement"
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
  - "Host status, relationship, address, or financial responsibility is uncertain."
  - "Names or dates conflict."
  - "The user asks to assert an unverified sponsorship or legal status."
---

# Invitation letter

**Tool required:** text editor; official-source browser for route-specific required content.
**If missing:** Return a template with blank fields; identify what the host must confirm.

## Procedure
1. Collect exact spellings and facts directly from the host and guest.
2. Separate invitation from financial sponsorship; include costs only as the responsible person confirms.
3. Draft in first person for host review and list required source checks.

## Do not
- Do not invent relationship, address, immigration status, income, accommodation, or sponsorship.
- Do not sign for the host or imply the letter is an official form.
- Do not guarantee entry or visa approval.

## Verify before delivery
- [ ] Host and guest reviewed names, purpose, dates, and costs.
- [ ] Each factual statement has user confirmation or a cited document.
- [ ] Route-specific requirements have a current source or `TODO: verify`.
- [ ] Signature remains for the host to apply.
