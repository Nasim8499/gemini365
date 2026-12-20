/**
 * VisaHOBe workbench skills and knowledge.
 * Every skill is a real, runnable prompt: the server adds the shared knowledge base
 * and returns one long, structured answer. No skill is a placeholder.
 */
export type SkillGroup =
  | "Visa routes"
  | "Documents"
  | "Evidence"
  | "Case strategy"
  | "Forms"
  | "Compliance"
  | "Settlement";

export type Skill = {
  id: string;
  name: string;
  group: SkillGroup;
  blurb: string;
  ask: string;
};

export const KNOWLEDGE = `# VisaHOBe consular knowledge base (2026)

## Fee anchors
- Schengen Type C: EUR 90 adult, EUR 45 child 6-12, free under 6.
- UK Standard Visitor: GBP 127 (6 months).
- Australia Subclass 600: AUD 195.
- Turkey e-Visa: USD 50 single, USD 60 multiple.
- Saudi tourist eVisa: SAR 535 including insurance.
- Bahrain eVisa: BHD 9 (2 weeks), BHD 16 (1 month).
- Malaysia eVisa: MYR 105; MDAC free.
- Russia unified e-Visa: USD 52.
Fees change: confirm on the official portal before quoting.

## Universal evidence rules
- Passport valid six months beyond intended departure, two blank pages, no laminate damage.
- Bank statements: six continuous months, bank stamped, holder name matching the passport.
- Employment letter: letterhead, signatory name and designation, salary, leave dates, return to duty.
- Photographs to the mission specification; mismatched photos lose the appointment.
- Translation: certified, stamped, attached to the original.
- Any document that cannot be verified weakens the whole file.

## Assessment logic officers apply
1. Is the purpose credible for this profile?
2. Can the applicant afford the trip from declared, verifiable funds?
3. Will the applicant return? Employment, property, family, studies, business.
4. Is every document consistent and verifiable?
5. Is there any adverse history, and was it declared?

## Answer style
- Lead with the decision the applicant needs, then evidence, then risk.
- Quote fees and timelines only as "confirm on the portal" unless read in this session.
- Never promise an outcome. State what the evidence supports and what is missing.`;

export const SKILLS: Skill[] = [
  { id: "work-permit", name: "Work permit case build", group: "Visa routes", blurb: "Employer, labour approval, contract and salary evidence.", ask: "Build a complete work permit case for {country}: employer documents, labour approval, contract terms, salary and deductions, medical and police clearance, and the return-ticket rule." },
  { id: "visitor", name: "Visitor visa case build", group: "Visa routes", blurb: "Purpose, funds, ties and return evidence.", ask: "Build a visitor visa case for {country}: purpose statement, itinerary, funds, accommodation, ties and return evidence." },
  { id: "student", name: "Student route case build", group: "Visa routes", blurb: "Offer, CoE/CAS, tuition, language, GTE.", ask: "Build a student visa case for {country}: offer letter, CoE/CAS, tuition receipt, language test, GTE or SOP and funds." },
  { id: "family", name: "Family and dependants", group: "Visa routes", blurb: "Relationship proof and sponsorship.", ask: "Build a family and dependant case for {country}: relationship documents, sponsor income, accommodation and school arrangements." },
  { id: "business", name: "Business visitor route", group: "Visa routes", blurb: "Trade licence, invitation, meetings.", ask: "Build a business visitor case for {country}: company documents, invitation, meeting purpose and funding." },
  { id: "sponsored", name: "Employer sponsored route", group: "Visa routes", blurb: "Sponsorship, labour market test, nomination.", ask: "Build an employer sponsored case for {country}: sponsorship approval, labour market testing, nomination and the worker's evidence." },
  { id: "residence", name: "Residence and long stay", group: "Visa routes", blurb: "Long-stay criteria and renewals.", ask: "Explain the residence and long-stay routes for {country}: criteria, evidence, renewal and the risks." },
  { id: "transit", name: "Transit and short connections", group: "Visa routes", blurb: "Transit rules and airside limits.", ask: "Explain transit visa rules for {country}: who needs one, airside limits and connection risks." },
  { id: "checklist", name: "Document checklist", group: "Documents", blurb: "Full checklist marked by issuer.", ask: "Produce a full document checklist for a {visa} application to {country}, marking each item CLIENT, ISSUER or AGENCY." },
  { id: "cover-letter", name: "Cover letter", group: "Documents", blurb: "One page, indexed, weakness addressed.", ask: "Write a cover letter for a {visa} application to {country} for an applicant named {name}, indexed to the enclosures." },
  { id: "itinerary", name: "Itinerary and bookings", group: "Documents", blurb: "Day by day, matching every date.", ask: "Draft a day-by-day itinerary for a {days}-day trip to {country}, with bookings that match the dates." },
  { id: "voucher", name: "Accommodation voucher", group: "Documents", blurb: "Property-issued voucher wording.", ask: "Draft the accommodation voucher wording for {country}, and list what the property must stamp." },
  { id: "noc", name: "NOC and employment letter", group: "Documents", blurb: "Leave approval and return to duty.", ask: "Draft an employment letter and NOC for {country}, including leave dates and return to duty." },
  { id: "affidavit", name: "Financial affidavit", group: "Documents", blurb: "Source of funds declaration.", ask: "Draft a financial affidavit for a {visa} application, stating source of funds and the notary requirement." },
  { id: "sop", name: "Statement of purpose", group: "Documents", blurb: "Study and work SOP.", ask: "Write a statement of purpose for a {visa} application to {country}, one page, concrete and verifiable." },
  { id: "invitation", name: "Host invitation letter", group: "Documents", blurb: "Host status and address proof.", ask: "Draft a host invitation letter for {country}, listing the host's status, address and what the host must attach." },
  { id: "bank-audit", name: "Bank statement audit", group: "Evidence", blurb: "Six months, continuity, deposits.", ask: "Audit a bank statement file for a {country} application: continuity, salary credits, large deposits and the balance needed." },
  { id: "funds", name: "Funds and budget", group: "Evidence", blurb: "Budget, margin, sponsor rules.", ask: "Build a trip budget and funds test for a {days}-day trip to {country}, including the margin an officer expects." },
  { id: "employment", name: "Employment evidence", group: "Evidence", blurb: "Contract, payslips, leave.", ask: "List the employment evidence for a {country} application and how each item is verified." },
  { id: "property", name: "Property and ties", group: "Evidence", blurb: "Return indicators that carry weight.", ask: "Explain the property and ties evidence that matters for a {country} application and how to present it." },
  { id: "travel-history", name: "Travel history file", group: "Evidence", blurb: "Old visas, stamps, compliance.", ask: "Build a travel history file for a {country} application: what to list, what to attach and how to present compliance." },
  { id: "insurance", name: "Insurance and medical", group: "Evidence", blurb: "Cover, panel clinics, TB tests.", ask: "Explain the insurance and medical requirements for {country}: cover levels, panel clinics and validity windows." },
  { id: "police", name: "Police clearance", group: "Evidence", blurb: "Timing, validity, declaration.", ask: "Explain police clearance requirements for {country}: where to apply, how long it takes and the validity window." },
  { id: "translation", name: "Translation and attestation", group: "Evidence", blurb: "Certified translation and apostille.", ask: "Explain translation and attestation for {country}: certified translation, notary, apostille and the MOFA chain." },
  { id: "refusal-read", name: "Refusal read-through", group: "Case strategy", blurb: "Map each ground to new evidence.", ask: "Read a refusal for {country} and map every ground to the evidence that answers it, with a reappeal plan." },
  { id: "refusal-prevent", name: "Refusal prevention", group: "Case strategy", blurb: "Four failure causes and fixes.", ask: "Run a refusal prevention check for a {visa} application to {country} and list the fixes in priority order." },
  { id: "appeal", name: "Appeal and review", group: "Case strategy", blurb: "Deadlines, forms, grounds.", ask: "Explain appeal and review options for a refused {country} application: deadlines, forms and how to draft the grounds." },
  { id: "interview", name: "Interview preparation", group: "Case strategy", blurb: "Short factual answers.", ask: "Prepare an applicant for a {country} visa interview: the questions asked, one-line answers and the documents to carry." },
  { id: "profile-risk", name: "Profile risk review", group: "Case strategy", blurb: "Weakness before submission.", ask: "Review this profile for a {country} application and name the three weakest points with the evidence that fixes each." },
  { id: "country-brief", name: "Country brief", group: "Case strategy", blurb: "Rules, fees, timelines, portals.", ask: "Write a country brief for {country}: visa classes, fee anchors, processing times, biometrics and the official portal." },
  { id: "timeline", name: "Case timeline plan", group: "Case strategy", blurb: "Submission to travel dates.", ask: "Build a case timeline for {country}: documents, appointment, decision and travel, with the buffer an officer expects." },
  { id: "agency-scope", name: "Agency scope letter", group: "Case strategy", blurb: "Authority, fees, limits.", ask: "Draft the agency engagement and scope letter for a {country} application: authority, fees and what the agency cannot do." },
  { id: "form-600", name: "Australia 600 form map", group: "Forms", blurb: "Section by section field map.", ask: "Map every section of the Australia subclass 600 application for an applicant from {origin}, with the exact evidence for each field." },
  { id: "form-uk", name: "UK visitor form map", group: "Forms", blurb: "Sections, funds, ties.", ask: "Map the UK standard visitor application section by section, with the evidence for each answer." },
  { id: "form-schengen", name: "Schengen form map", group: "Forms", blurb: "Type C sections and annexes.", ask: "Map the Schengen Type C application section by section, with the annexes each answer needs." },
  { id: "form-fiji", name: "Fiji work permit form", group: "Forms", blurb: "Employer block, stamp, signatures.", ask: "Fill a Fiji work permit application section by section: employee details, employer block, stamp and signatures, leaving only the employee signature blank." },
  { id: "form-generic", name: "Any form field map", group: "Forms", blurb: "Turn a form into a field list.", ask: "Turn this visa form into a field list with the evidence needed for each field and the fields that must stay blank." },
  { id: "verify-permit", name: "Permit verification wording", group: "Compliance", blurb: "Status, validity, QR.", ask: "Draft the permit verification result for {country}: status, validity date and the QR that resolves to the record." },
  { id: "overstay", name: "Overstay and bans", group: "Compliance", blurb: "Consequences and recovery.", ask: "Explain overstay consequences and recovery for {country}: bans, re-entry and the evidence that helps." },
  { id: "rights", name: "Worker rights brief", group: "Compliance", blurb: "Wages, hours, complaints.", ask: "Write a worker rights brief for a {country} work permit: wages, hours, deductions, accommodation and the complaint route." },
  { id: "employer-check", name: "Employer due diligence", group: "Compliance", blurb: "Scam and compliance signals.", ask: "Run employer due diligence for a {country} job offer: registration checks, scam signals and the questions to ask before paying anything." },
  { id: "privacy", name: "Data and privacy note", group: "Compliance", blurb: "What is held and for how long.", ask: "Write the data handling note for a {country} application: what is held, who sees it and how long it is kept." },
  { id: "arrival", name: "Arrival checklist", group: "Settlement", blurb: "Border questions, printed pack.", ask: "Write the arrival checklist for {country}: documents to carry, border questions and the first-week steps." },
  { id: "accommodation", name: "Accommodation planning", group: "Settlement", blurb: "Costs, distance, deductions.", ask: "Plan accommodation for a {country} work permit: costs, distance to work, deductions and what to verify on arrival." },
  { id: "bank-account", name: "Bank and tax onboarding", group: "Settlement", blurb: "Account, tax number, remittance.", ask: "Explain bank account and tax onboarding for a new worker in {country}, including remittance and the documents needed." },
  { id: "medical-arrival", name: "Health and emergencies", group: "Settlement", blurb: "Insurance, clinic, emergency line.", ask: "Explain health cover and emergency steps for a worker in {country}: insurance, clinics and who to call." },
  { id: "family-join", name: "Family joining later", group: "Settlement", blurb: "Dependant route after arrival.", ask: "Explain how a worker in {country} brings family later: dependant route, income test and documents." },
  { id: "renewal", name: "Renewal and extension", group: "Settlement", blurb: "Timing and evidence.", ask: "Explain renewal and extension for a {country} permit: timing, evidence and the risks of a late application." },
];

export const SKILL_GROUPS: SkillGroup[] = ["Visa routes", "Documents", "Evidence", "Case strategy", "Forms", "Compliance", "Settlement"];

export function buildPrompt(skill: Skill, input: { country?: string; visa?: string; name?: string; days?: string; origin?: string; extra?: string }) {
  const fill = (text: string) =>
    text
      .replace(/\{country\}/g, input.country || "Fiji")
      .replace(/\{visa\}/g, input.visa || "work permit")
      .replace(/\{name\}/g, input.name || "the applicant")
      .replace(/\{days\}/g, input.days || "14")
      .replace(/\{origin\}/g, input.origin || "Bangladesh");
  const ask = fill(skill.ask);
  const extra = (input.extra || "").trim();
  return `${KNOWLEDGE}\n\n## Task\n${ask}\n\nAnswer in full: numbered sections, concrete documents, exact wording where a letter is needed, and the risks.${extra ? `\n\nApplicant notes: ${extra}` : ""}`;
}
