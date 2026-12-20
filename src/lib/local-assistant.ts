import { visaModeForPrompt } from "./visa-guidance";

/** Deterministic offline guidance. It intentionally avoids presenting itself as a generative model. */
export function localAssistantReply(prompt: string): string {
  const text = prompt.trim();
  const mode = visaModeForPrompt(text);
  const bangla = /[\u0980-\u09FF]/.test(text);
  const details =
    mode === "student"
      ? bangla
        ? [
            "কোন দেশে যেতে চান?",
            "কোন ডিগ্রি ও বিষয়?",
            "আপনার মোট বাজেট কত?",
            "আপনার বর্তমান শিক্ষাগত যোগ্যতা কী?",
          ]
        : [
            "Destination country?",
            "Degree level and field?",
            "Total budget?",
            "Current education/qualifications?",
          ]
      : mode === "work"
        ? bangla
          ? ["কোন দেশে যেতে চান?", "কোন কাজ/দক্ষতার পদ?", "নিয়োগকর্তা বা লিখিত job offer আছে কি?"]
          : [
              "Destination country?",
              "Job/skill category?",
              "Do you have an employer or written job offer?",
            ]
        : [];

  if (/\b(summar|summary|সারাংশ|সংক্ষেপ)\b/i.test(text)) {
    return bangla
      ? "আমি অফলাইনে চালু আছি। কোনো লেখা বা ডকুমেন্টের অংশ এখানে পেস্ট করুন—আমি দেওয়া তথ্যের ভিত্তিতে একটি সংক্ষিপ্ত সারাংশ সাজিয়ে দেব।"
      : "I’m running in offline mode. Paste the text or document excerpt you want summarized, and I can organize a concise summary from the information you provide.";
  }
  if (mode && details.length) {
    return bangla
      ? `আমি VisaHOBe-এর বিল্ট-ইন অফলাইন সহকারী। নির্ভুলভাবে পরবর্তী ধাপ সাজাতে আগে জানান:\n${details.map((x) => `• ${x}`).join("\n")}\n\nদেশভেদে নিয়ম বদলায়; আমি লাইভ সরকারি তথ্য যাচাই করছি না। আবেদন করার আগে সংশ্লিষ্ট সরকারি ইমিগ্রেশন/দূতাবাসের ওয়েবসাইটে যাচাই করুন।`
      : `I’m VisaHOBe’s built-in offline assistant. To tailor the next-step checklist, please share:\n${details.map((x) => `• ${x}`).join("\n")}\n\nRequirements vary by country. I have not checked live government information; verify current rules on the destination’s official immigration or embassy website before applying.`;
  }
  if (/\b(visa|immigration|embassy|study abroad|work permit|student)\b/i.test(text)) {
    return bangla
      ? "আমি অফলাইনে আছি এবং লাইভ ভিসা-নিয়ম যাচাই করতে পারি না। শিক্ষার্থীর জন্য গন্তব্য দেশ, ডিগ্রি, বিষয় ও বাজেট; কাজের জন্য গন্তব্য, কাজের ধরন ও job offer-এর অবস্থা জানান। তারপর আমি আপনার দেওয়া তথ্যের ভিত্তিতে একটি সাধারণ চেকলিস্ট সাজাতে সাহায্য করব। সরকারি নিয়ম সংশ্লিষ্ট ইমিগ্রেশন/দূতাবাসে যাচাই করুন।"
      : "I’m available offline, but can’t verify live visa rules. For study guidance, share your destination, degree level, field, and budget. For work guidance, share destination, job/skill category, and whether you have an offer. I can then organize a general checklist from your details. Confirm current requirements with the official immigration authority or embassy.";
  }
  return bangla
    ? "আমি VisaHOBe-এর বিল্ট-ইন অফলাইন সহকারী। আমি আপনার দেওয়া তথ্য গুছিয়ে চেকলিস্ট, পরিকল্পনা বা ডকুমেন্টের সারাংশ তৈরি করতে পারি; তবে লাইভ ওয়েব অনুসন্ধান বা AI মডেল সংযোগ নেই। কী নিয়ে সাহায্য চান?"
    : "I’m VisaHOBe’s built-in offline assistant. I can organize information you provide into checklists, plans, or document summaries, but I don’t have live web access or a connected generative AI model. What would you like help with?";
}
