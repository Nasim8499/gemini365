---
name: "itinerary-letter"
description: "Drafts a truthful proposed travel itinerary from dates and plans supplied by the applicant."
when_to_use:
  - "An applicant needs an itinerary letter draft."
  - "A route requires a travel plan but the booking is not yet confirmed."
  - "Existing travel details need a clear letter format."
inputs:
  - name: applicant_name
    type: "string, as on passport"
  - name: destination
    type: "string"
  - name: travel_dates
    type: "object, user-provided start and end dates"
  - name: stays_and_transit
    type: "list[object], only confirmed or proposed details"
  - name: booking_status
    type: "enum, proposed or confirmed"
  - name: source
    type: "string, evidence source for confirmed bookings"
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
  - "Dates or locations are missing or conflict."
  - "A booking is claimed without user evidence."
  - "A destination-specific requirement is not officially sourced."
---

# Travel itinerary letter

**Tool required:** text editor; official-source browser only if quoting visa-specific itinerary rules.
**If missing:** Return a fill-in template; mark unknowns `TODO: verify` and do not imply bookings exist.

## Procedure
1. Ask for applicant name, destination, exact dates, and real stay/transit details.
2. Label the plan `PROPOSED` unless the user provides evidence of confirmed bookings.
3. Draft a concise letter and list missing facts and any official requirement source separately.

## Do not
- Do not invent reservations, ticket numbers, hotels, payment, or confirmation status.
- Do not guarantee visa approval or claim an itinerary meets a rule without a dated official source.
- Do not submit or purchase travel.

## Verify before delivery
- [ ] Names and dates match user-provided evidence.
- [ ] Proposed and confirmed arrangements are clearly distinguished.
- [ ] Every route-specific requirement has a source and checked date or `TODO: verify`.
- [ ] No invented reservation or booking reference appears.
