import { describe, expect, it } from "vitest";
import {
  OFFICIAL_PORTALS,
  needsGrounding,
  officialPortalFor,
  orderSources,
  portalsForQuestion,
  priorityDomains,
  sourcesBlock,
} from "./web-grounding";

describe("official portals", () => {
  it("lists the owner's eight countries with their portals", () => {
    expect(OFFICIAL_PORTALS.map((p) => [p.country, p.url])).toEqual([
      ["Australia", "https://immi.homeaffairs.gov.au"],
      ["Serbia", "https://mfa.gov.rs"],
      ["Russia", "https://evisa.kdmid.ru"],
      ["Turkey", "https://evisa.gov.tr"],
      ["Singapore", "https://mom.gov.sg"],
      ["Malaysia", "https://esd.imi.gov.my"],
      ["Saudi Arabia", "https://visa.mofa.gov.sa"],
      ["Bahrain", "https://www.evisa.gov.bh"],
    ]);
  });

  it("puts the named country's portal first for a question in English or Bangla", () => {
    expect(priorityDomains("Singapore work pass fee?")).toEqual(["mom.gov.sg"]);
    expect(portalsForQuestion("তুরস্কের ই-ভিসা কত দিনে হয়?").map((p) => p.country)).toEqual([
      "Turkey",
    ]);
    expect(priorityDomains("visa processing time?")).toHaveLength(8);
  });

  it("recognises a portal page and rejects look-alike hosts", () => {
    expect(officialPortalFor("https://www.mom.gov.sg/passes-and-permits")?.country).toBe(
      "Singapore",
    );
    expect(officialPortalFor("https://evisa.gov.bh/apply")?.country).toBe("Bahrain");
    expect(officialPortalFor("https://mom.gov.sg.example.com/fees")).toBeNull();
    expect(officialPortalFor("https://visaguide.example/singapore")).toBeNull();
  });
});

describe("which questions get a live lookup", () => {
  it("looks up visa questions and skips unrelated ones", () => {
    expect(needsGrounding("What is the Bahrain eVisa fee?")).toBe(true);
    expect(needsGrounding("মালয়েশিয়ার ভিসার জন্য কী কী লাগে?")).toBe(true);
    expect(needsGrounding("Hello")).toBe(false);
    expect(needsGrounding("Make this photo background white")).toBe(false);
  });
});

describe("cited sources", () => {
  const cited = [
    { url: "https://visaguide.example/sg?utm_source=openai", title: "Guide" },
    { url: "https://www.mom.gov.sg/passes?utm_source=openai", title: "Work passes" },
    { url: "https://www.mom.gov.sg/passes", title: "Work passes" },
    { url: "https://www.ica.gov.sg/enter?googsrc=ai", title: "ICA" },
  ];

  it("lists official portals first, once each, without tracking tags", () => {
    expect(orderSources(cited).map((s) => s.url)).toEqual([
      "https://www.mom.gov.sg/passes",
      "https://www.ica.gov.sg/enter",
      "https://visaguide.example/sg",
    ]);
  });

  it("writes the checked date and marks official and other sources", () => {
    const block = sourcesBlock(cited, "2026-12-26", "Singapore work pass");
    expect(block).toContain("যাচাইয়ের তারিখ: 2026-12-26");
    expect(block).toContain("1. [সরকারি পোর্টাল — সিঙ্গাপুর] Work passes — https://www.mom.gov.sg/passes");
    expect(block).toContain("2. [সরকারি সাইট] ICA — https://www.ica.gov.sg/enter");
    expect(block).toContain("3. [অন্যান্য সূত্র] Guide — https://visaguide.example/sg");
  });

  it("says so when nothing was cited, with the date and the portal to check", () => {
    const block = sourcesBlock([], "2026-12-26", "Singapore work pass");
    expect(block).toContain("কোনো সূত্র পাওয়া যায়নি");
    expect(block).toContain("2026-12-26");
    expect(block).toContain("https://mom.gov.sg");
    expect(block).not.toContain("evisa.gov.tr");
  });

  it("warns when no official portal was among the sources", () => {
    const block = sourcesBlock([cited[0]!], "2026-12-26", "Singapore");
    expect(block).toContain("সরকারি পোর্টাল থেকে এই উত্তরে কোনো সূত্র পাওয়া যায়নি");
    expect(block).toContain("https://mom.gov.sg");
  });
});
