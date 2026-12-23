---
name: "bank-statement-lookalike"
description: "Refuses bank-statement replicas and offers a clearly separate budget summary from user data."
when_to_use:
  - "A user requests a bank-statement template or lookalike."
  - "A visa file needs financial evidence organized."
  - "A genuine statement needs a plain-language summary."
inputs:
  - name: request
    type: "string, requested output"
  - name: user_supplied_totals
    type: "object, optional user-entered figures"
  - name: currency
    type: "string, user-specified"
  - name: source
    type: "string, genuine record or official requirement source"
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
  - "The request seeks a bank-branded or realistic financial record."
  - "Figures are not explicitly supplied or do not reconcile."
  - "No safe alternative is accepted."
---

# Bank record safe alternative

**Tool required:** calculator for arithmetic; text editor for a clearly labelled personal budget summary.
**If missing:** Decline the replica and offer a budget summary or checklist for obtaining a genuine bank-issued statement.

## Procedure
1. Do not create or edit a bank statement or bank-branded layout.
2. Offer a plain document titled `PERSONAL BUDGET SUMMARY — NOT A BANK STATEMENT` using only user-entered totals.
3. Check arithmetic with a calculator and attach a `source` field for each figure if the user supplied evidence.

## Do not
- Do not create transaction rows, account numbers, bank logos, balances, seals, signatures, or statement formatting.
- Do not alter genuine financial evidence or fabricate funds, deposits, income, or dates.
- Do not present a personal summary as proof of funds.

## Verify before delivery
- [ ] No replica or bank-branded evidence was generated.
- [ ] The alternative is visibly labelled not a bank statement.
- [ ] Every amount came from the user and arithmetic was checked.
- [ ] Missing visa finance rules are marked `TODO: verify` with a source field.
