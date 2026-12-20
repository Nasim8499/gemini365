# Bank record safe alternative playbook

Use this procedure with the matching `skills/bank-statement-lookalike/SKILL.md`. This playbook does not grant tools or replace the source document.

## Before you start
1. Confirm the task, client consent, destination/route where relevant, and the exact requested output.
2. Check the available tools and access. If the required tool is missing, use the skill fallback and say what was not completed.
3. Keep the original unchanged. Minimize personal data and do not copy it into logs or examples.

## Procedure
1. Do not create or edit a bank statement or bank-branded layout.
2. Offer a plain document titled `PERSONAL BUDGET SUMMARY — NOT A BANK STATEMENT` using only user-entered totals.
3. Check arithmetic with a calculator and attach a `source` field for each figure if the user supplied evidence.
4. If any input is missing or sources conflict, stop the affected step and mark it `TODO: verify`; add a `source` field.
5. Return only the format stated by the skill. Identify drafts, proposed plans, and fictional specimens clearly.
6. Ask the applicant to review all personal details. Stop before submission, payment, booking, OTP/CAPTCHA, or third-party contact.

## Recovery
- The request seeks a bank-branded or realistic financial record.
- Figures are not explicitly supplied or do not reconcile.
- No safe alternative is accepted.

## Completion check
- [ ] No replica or bank-branded evidence was generated.
- [ ] The alternative is visibly labelled not a bank statement.
- [ ] Every amount came from the user and arithmetic was checked.
- [ ] Missing visa finance rules are marked `TODO: verify` with a source field.
