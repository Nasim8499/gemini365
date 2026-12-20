# Travel itinerary letter playbook

Use this procedure with the matching `skills/itinerary-letter/SKILL.md`. This playbook does not grant tools or replace the source document.

## Before you start
1. Confirm the task, client consent, destination/route where relevant, and the exact requested output.
2. Check the available tools and access. If the required tool is missing, use the skill fallback and say what was not completed.
3. Keep the original unchanged. Minimize personal data and do not copy it into logs or examples.

## Procedure
1. Ask for applicant name, destination, exact dates, and real stay/transit details.
2. Label the plan `PROPOSED` unless the user provides evidence of confirmed bookings.
3. Draft a concise letter and list missing facts and any official requirement source separately.
4. If any input is missing or sources conflict, stop the affected step and mark it `TODO: verify`; add a `source` field.
5. Return only the format stated by the skill. Identify drafts, proposed plans, and fictional specimens clearly.
6. Ask the applicant to review all personal details. Stop before submission, payment, booking, OTP/CAPTCHA, or third-party contact.

## Recovery
- Dates or locations are missing or conflict.
- A booking is claimed without user evidence.
- A destination-specific requirement is not officially sourced.

## Completion check
- [ ] Names and dates match user-provided evidence.
- [ ] Proposed and confirmed arrangements are clearly distinguished.
- [ ] Every route-specific requirement has a source and checked date or `TODO: verify`.
- [ ] No invented reservation or booking reference appears.
