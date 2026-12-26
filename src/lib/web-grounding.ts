/**
 * Web grounding for visa answers: which questions get a live web lookup, which official
 * portals come first, and how the cited sources and their checked date are written.
 * Pure data and functions, no network: the server chain does the lookup.
 */

export type Portal = {
  country: string;
  /** Bangla name used in the reply */
  bn: string;
  url: string;
  /** lowercase words that name the country in a question */
  aliases: string[];
};

/** Owner-supplied portals for the eight operating countries. Starting points, not proof of any rule. */
export const OFFICIAL_PORTALS: Portal[] = [
  {
    country: "Australia",
    bn: "অস্ট্রেলিয়া",
    url: "https://immi.homeaffairs.gov.au",
    aliases: ["australia", "australian", "অস্ট্রেলিয়া"],
  },
  {
    country: "Serbia",
    bn: "সার্বিয়া",
    url: "https://mfa.gov.rs",
    aliases: ["serbia", "serbian", "সার্বিয়া"],
  },
  {
    country: "Russia",
    bn: "রাশিয়া",
    url: "https://evisa.kdmid.ru",
    aliases: ["russia", "russian", "রাশিয়া"],
  },
  {
    country: "Turkey",
    bn: "তুরস্ক",
    url: "https://evisa.gov.tr",
    aliases: ["turkey", "turkiye", "türkiye", "turkish", "তুরস্ক", "তুর্কি"],
  },
  {
    country: "Singapore",
    bn: "সিঙ্গাপুর",
    url: "https://mom.gov.sg",
    aliases: ["singapore", "singaporean", "সিঙ্গাপুর"],
  },
  {
    country: "Malaysia",
    bn: "মালয়েশিয়া",
    url: "https://esd.imi.gov.my",
    aliases: ["malaysia", "malaysian", "মালয়েশিয়া"],
  },
  {
    country: "Saudi Arabia",
    bn: "সৌদি আরব",
    url: "https://visa.mofa.gov.sa",
    aliases: ["saudi", "ksa", "সৌদি"],
  },
  {
    country: "Bahrain",
    bn: "বাহরাইন",
    url: "https://www.evisa.gov.bh",
    aliases: ["bahrain", "bahraini", "বাহরাইন"],
  },
];

const VISA_TOPIC =
  /\b(visa|e-?visa|permit|immigration|embassy|consulate|passport|residence|residency|citizenship|work pass|employment pass|iqama|sponsor|processing time|eligibility)\b|ভিসা|ইমিগ্রেশন|দূতাবাস|পাসপোর্ট|পারমিট|অনুমতি|ওয়ার্ক পাস/i;

const host = (url: string): string | null => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

const hasAlias = (text: string, alias: string) =>
  /^[a-z]+$/.test(alias) ? new RegExp(`\\b${alias}\\b`, "i").test(text) : text.includes(alias);

/** The operating countries a question names, in the owner's order. */
export function portalsForQuestion(question: string): Portal[] {
  const text = question.toLowerCase();
  return OFFICIAL_PORTALS.filter((portal) => portal.aliases.some((a) => hasAlias(text, a)));
}

/** A question gets a live lookup when it names an operating country or is about a visa matter. */
export function needsGrounding(question: string): boolean {
  if (!question.trim()) return false;
  return portalsForQuestion(question).length > 0 || VISA_TOPIC.test(question);
}

/** The official portal a URL belongs to: the portal's own host or a subdomain of it. */
export function officialPortalFor(url: string): Portal | null {
  const h = host(url);
  if (!h) return null;
  return (
    OFFICIAL_PORTALS.find((portal) => {
      const p = host(portal.url);
      return p !== null && (h === p || h.endsWith(`.${p}`));
    }) ?? null
  );
}

/** Domains the lookup should open first for this question. */
export function priorityDomains(question: string): string[] {
  const named = portalsForQuestion(question);
  return (named.length ? named : OFFICIAL_PORTALS).flatMap((portal) => host(portal.url) ?? []);
}

export function groundingInstructions(question: string, checkedDate: string): string {
  const named = portalsForQuestion(question);
  const list = (named.length ? named : OFFICIAL_PORTALS)
    .map((portal) => `- ${portal.country}: ${portal.url}`)
    .join("\n");
  return `LIVE WEB LOOKUP (this overrides any earlier line saying the app cannot browse)
You have a web search tool in this reply. Today's date is ${checkedDate}.
1. Search before stating any visa rule, fee, document requirement, eligibility condition or processing time.
2. Search the official portal first, with a site: query on its domain. Official portals for this question:
${list}
3. Use another source only when the official portal does not cover the point, and prefer a government or embassy site. Say plainly when a point comes from a non-official source.
4. Put the source link right after each fact it supports. Never write a URL you did not open in this reply.
5. If the search finds no source for a point, write "TODO: verify" for that point and name the official portal to check. Never fill the gap from memory.
6. Do not write your own source list at the end; the app adds the list of sources with the checked date.`;
}

/** Added to the instructions when the live lookup could not run, so the reply stays honest. */
export function ungroundedNote(question: string): string {
  const named = portalsForQuestion(question);
  const list = (named.length ? named : OFFICIAL_PORTALS)
    .map((portal) => `${portal.country}: ${portal.url}`)
    .join("; ");
  return `LIVE WEB LOOKUP UNAVAILABLE for this reply. Do not claim you searched or checked any website. Do not state exact fees, processing times or rule details as current; mark them "TODO: verify" and send the user to the official portal (${list}). Say in Bangla that live checking was not available for this answer.`;
}

/** A government site that is not one of the owner's portals, such as a ministry or embassy page. */
export function isGovernmentSite(url: string): boolean {
  const h = host(url);
  return h !== null && h.split(".").some((label) => /^(gov|govt|gouv|government)$/.test(label));
}

export type Citation = { url: string; title?: string | undefined };

const clean = (url: string): string | null => {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|googsrc$)/i.test(key)) u.searchParams.delete(key);
    }
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
};

type Source = Citation & { portal: Portal | null; government: boolean };

/**
 * Unique sources: the owner's official portals first, then other government sites, then
 * the rest, each group keeping the order it was cited in.
 */
export function orderSources(citations: Citation[]): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const c of citations) {
    const url = clean(c.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      url,
      title: c.title?.trim() || undefined,
      portal: officialPortalFor(url),
      government: isGovernmentSite(url),
    });
  }
  return [
    ...out.filter((s) => s.portal),
    ...out.filter((s) => !s.portal && s.government),
    ...out.filter((s) => !s.portal && !s.government),
  ];
}

/** The Bangla source list appended to a grounded reply. Every list carries the checked date. */
export function sourcesBlock(citations: Citation[], checkedDate: string, question: string): string {
  const sources = orderSources(citations);
  if (!sources.length) {
    const named = portalsForQuestion(question);
    const portals = (named.length ? named : OFFICIAL_PORTALS)
      .map((portal) => `- ${portal.bn}: ${portal.url}`)
      .join("\n");
    return `\n\n---\nসূত্র: এই উত্তরের জন্য অনলাইনে কোনো সূত্র পাওয়া যায়নি (খোঁজার তারিখ: ${checkedDate})। উপরের তথ্য যাচাই করা হয়নি; আবেদন করার আগে সরকারি পোর্টালে মিলিয়ে নিন:\n${portals}`;
  }
  const lines = sources.map((s, i) => {
    const label = s.portal
      ? `[সরকারি পোর্টাল — ${s.portal.bn}] `
      : s.government
        ? "[সরকারি সাইট] "
        : "[অন্যান্য সূত্র] ";
    return `${i + 1}. ${label}${s.title ? `${s.title} — ` : ""}${s.url}`;
  });
  const named = portalsForQuestion(question);
  const warn = sources.some((s) => s.portal)
    ? ""
    : `\nআপনার তালিকার সরকারি পোর্টাল থেকে এই উত্তরে কোনো সূত্র পাওয়া যায়নি; আবেদন করার আগে সেখানে মিলিয়ে নিন${
        named.length ? `: ${named.map((portal) => portal.url).join(", ")}` : "।"
      }`;
  return `\n\n---\nসূত্র (যাচাইয়ের তারিখ: ${checkedDate})\n${lines.join("\n")}${warn}`;
}
