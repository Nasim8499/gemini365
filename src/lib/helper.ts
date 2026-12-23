// Visa helper rules shared by the server and the tests.
// The helper may only repeat information the owner has verified; anything else goes to the owner.

export type VerifiedAnswer = {
  id: string;
  topic: string;
  question: string;
  answer: string;
  source: string;
  checked_on: string;
};

export type ModelVerdict = {
  status: "answered" | "unanswered";
  answer: string;
  answer_keys: string[];
};

export type HelperSource = { source: string; checkedOn: string };

export type HelperReply =
  | { status: "answered"; answer: string; sources: HelperSource[] }
  | { status: "unanswered"; answer: string };

/** Short keys ("A1", "A2") the model cites instead of long ids. */
export const answerKey = (index: number) => `A${index + 1}`;

export function unansweredText(question: string): string {
  return /[\u0980-\u09FF]/.test(question)
    ? "এই প্রশ্নের যাচাই করা উত্তর আমার কাছে নেই, তাই আমি অনুমান করে কিছু বলব না। আপনার প্রশ্নটি VisaHOBe টিমের কাছে পাঠানো হয়েছে।"
    : "I don't have verified information on that, so I won't guess. Your question has been passed to the VisaHOBe team.";
}

/**
 * Turns the model's verdict into what the visitor sees. A reply counts as answered only when it
 * cites at least one verified entry that really exists; otherwise the question is unanswered.
 */
export function resolveHelperReply(
  verdict: ModelVerdict | null,
  answers: VerifiedAnswer[],
  question: string,
): HelperReply {
  const unanswered: HelperReply = { status: "unanswered", answer: unansweredText(question) };
  if (!verdict || verdict.status !== "answered" || !verdict.answer.trim()) return unanswered;
  const cited = answers.filter((_, index) => verdict.answer_keys.includes(answerKey(index)));
  if (!cited.length) return unanswered;
  const sources: HelperSource[] = [];
  for (const entry of cited) {
    if (!sources.some((s) => s.source === entry.source && s.checkedOn === entry.checked_on))
      sources.push({ source: entry.source, checkedOn: entry.checked_on });
  }
  return { status: "answered", answer: verdict.answer.trim(), sources };
}
