import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Eye,
  ImagePlus,
  Menu,
  MousePointer2,
  Redo2,
  Undo2,
  Wand2,
  ZoomIn,
  ZoomOut,
  SquareDashed,
  X,
  ChevronDown,
  Image as ImageIcon,
  PanelLeft,
  PanelRight,
  Maximize2,
  MessageSquareText,
} from "lucide-react";
import Background from "./Background";
import Composer from "./Composer";
import { composerChips } from "./SkillChips";
import EditPanel from "./EditPanel";
import Sidebar from "./Sidebar";
import AgentHub from "./AgentHub";
import WorkspaceDrawers, { type DrawerKind } from "./WorkspaceDrawers";
import PdfChatPanel, { type PdfPageText } from "./PdfChatPanel";
import { phaseLabel, pulseEdit, type EditPhase } from "../lib/edit-fx";
import Sparkle from "./Sparkle";
import Stage from "./Stage";
import LaunchDashboard from "./LaunchDashboard";
import AnimatedReply from "./AnimatedReply";
import { useServerFn } from "@tanstack/react-start";
import { analyzeRegion, fontString } from "../lib/analyze";
import { applyOps, currentText, summarizeChanges, type AppliedChange } from "../lib/doc-edit";
import { planDocEdit } from "../lib/doc-edit.functions";
import {
  detectRegions,
  docFromCanvas,
  docFromFile,
  exportDoc,
  regionFromBox,
  uid,
} from "../lib/docs";
import { onOcrProgress, setOcrLanguage, type OcrLanguage } from "../lib/ocr";
import { mergeDetectedRegions } from "../lib/regions";
import {
  ARENA_BASE_URL,
  COARENA_BASE_URL,
  GATEWAY_BASE_URL,
  NEAR_AI_BASE_URL,
  ABLITERATION_BASE_URL,
  fetchCoarenaModels,
  requestDocumentEdits,
  streamChatReply,
  verifyCoarenaKey,
  type ChatTurn,
  type CoarenaModel,
  type AiProvider,
} from "../lib/ai";
import type { Box, Doc, PageData, Region } from "../lib/types";
import { cn } from "../utils/cn";
import { AGENT_STORAGE_KEY, parseAgentState, type AgentState } from "../lib/agent";
import { VISA_AGENT_INSTRUCTIONS, visaModeForPrompt } from "../lib/visa-guidance";
import { localAssistantReply } from "../lib/local-assistant";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const readSetting = (key: string) => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
};

function RegionCardPreview({ page, region }: { page: PageData; region: Region }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    canvas.width = 144;
    canvas.height = 76;
    context.fillStyle = "#f6f7f7";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const pad = 2;
    const sw = Math.max(1, Math.min(page.width - region.x, region.w));
    const sh = Math.max(1, Math.min(page.height - region.y, region.h));
    context.drawImage(
      page.base,
      region.x,
      region.y,
      sw,
      sh,
      pad,
      pad,
      canvas.width - 2 * pad,
      canvas.height - 2 * pad,
    );
  }, [page.base, page.width, page.height, region.x, region.y, region.w, region.h]);
  return (
    <canvas
      ref={ref}
      className="h-[76px] w-full rounded-xl bg-neutral-100 [image-rendering:crisp-edges]"
      aria-hidden="true"
    />
  );
}

export default function App() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [editPanelOpen, setEditPanelOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<"select" | "draw" | "restyle" | "resize" | "erase" | "describe">(
    "select",
  );
  const [selectOpen, setSelectOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pdfChatOpen, setPdfChatOpen] = useState(false);
  const [compare, setCompare] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [dropping, setDropping] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportPages, setExportPages] = useState<number[]>([]);
  const [exportMode, setExportMode] = useState<"flattened" | "text-overlay">("flattened");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [editPhase, setEditPhase] = useState<EditPhase>(null);
  const [chatTurns, setChatTurns] = useState<
    { id: string; role: "user" | "assistant"; content: string }[]
  >([]);
  const [chatStreaming, setChatStreaming] = useState(false);
  const [provider, setProvider] = useState<AiProvider>(() => {
    const saved = readSetting("visahobe.ai-provider");
    if (saved === "nearai" || saved === "abliteration") return saved;
    return saved === "builtin" ? "builtin" : "server";
  });
  const [providerDraft, setProviderDraft] = useState<AiProvider>(provider);
  const [agentState, setAgentState] = useState<AgentState>(() =>
    parseAgentState(readSetting(AGENT_STORAGE_KEY)),
  );
  const [apiKey, setApiKey] = useState(() => readSetting("visahobe.coarena-key") ?? "");
  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [apiBaseUrl, setApiBaseUrl] = useState(
    () => readSetting("visahobe.coarena-base-url") ?? "",
  );
  const [baseUrlDraft, setBaseUrlDraft] = useState(apiBaseUrl);
  const [modelId, setModelId] = useState(() => readSetting("visahobe.coarena-model") ?? "");
  const [modelDraft, setModelDraft] = useState(modelId);
  const [models, setModels] = useState<CoarenaModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [ocrLanguage, setOcrLanguageState] = useState<OcrLanguage>(() => {
    const saved = readSetting("visahobe.ocr-language");
    return saved === "eng+ben" || saved === "eng+hin" || saved === "eng+ara" ? saved : "eng";
  });
  const [keyCheck, setKeyCheck] = useState<string | null>(null);
  const docsRef = useRef(docs);
  docsRef.current = docs;
  const detecting = useRef(new Set<string>());
  const msgTimer = useRef<number>(0);
  const landingImg = useRef<HTMLInputElement>(null);
  const landingPdf = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const editChatRef = useRef<HTMLDivElement>(null);
  const planEdit = useServerFn(planDocEdit);

  const doc = useMemo(() => docs.find((d) => d.id === activeId) ?? null, [docs, activeId]);
  const page = doc ? doc.pages[doc.pageIdx] : null;
  /** Every readable line of the open document, page by page, for grounded PDF chat. */
  const pdfPages = useMemo<PdfPageText[]>(() => {
    if (!doc) return [];
    return doc.pages.map((p, i) => ({
      page: i + 1,
      text: p.regions
        .map((r) => currentText(r).trim())
        .filter(Boolean)
        .join(" "),
    }));
  }, [doc]);
  const agentDocumentText = useMemo(
    () =>
      doc?.pages
        .flatMap((item) =>
          item.regions.map((region) => (region.edited ? region.newText : region.text)),
        )
        .filter(Boolean)
        .join("\n")
        .slice(0, provider === "nearai" || provider === "abliteration" ? 300_000 : 12_000) ?? "",
    [doc, provider],
  );

  const say = useCallback((text: string) => {
    setMsg(text);
    window.clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => setMsg(null), 7000);
  }, []);

  useEffect(() => {
    onOcrProgress((p) => setProgress(p));
    return () => onOcrProgress(null);
  }, []);

  useEffect(() => {
    setOcrLanguage(ocrLanguage);
    try {
      localStorage.setItem("visahobe.ocr-language", ocrLanguage);
    } catch {
      /* storage can be disabled */
    }
  }, [ocrLanguage]);

  useEffect(() => {
    try {
      localStorage.setItem(AGENT_STORAGE_KEY, JSON.stringify(agentState));
      setLastSavedAt(Date.now());
    } catch {
      say("Agent workspace could not save locally. Browser storage may be full or disabled.");
    }
  }, [agentState, say]);

  // ---------- state helpers ----------
  const updatePage = useCallback((docId: string, pi: number, fn: (p: PageData) => PageData) => {
    setDocs((ds) =>
      ds.map((d) =>
        d.id !== docId ? d : { ...d, pages: d.pages.map((p, i) => (i === pi ? fn(p) : p)) },
      ),
    );
  }, []);

  const commit = useCallback(
    (docId: string, pi: number, fn: (r: Region[]) => Region[], key = "") => {
      updatePage(docId, pi, (p) => {
        const now = Date.now();
        const coalesce = !!key && key === p.lastKey && now - p.lastTime < 1500;
        const before = new Map(p.regions.map((r) => [r.id, r]));
        const next = fn(p.regions);
        // every edit path animates: anything whose text or box moved blooms once
        const touched = next
          .filter((r) => {
            const prev = before.get(r.id);
            return (
              !prev ||
              prev.newText !== r.newText ||
              prev.x !== r.x ||
              prev.y !== r.y ||
              prev.w !== r.w ||
              prev.h !== r.h
            );
          })
          .map((r) => r.id);
        if (touched.length) queueMicrotask(() => pulseEdit(touched));
        return {
          ...p,
          regions: next,
          past: coalesce ? p.past : [...p.past.slice(-49), p.regions],
          future: [],
          lastKey: key,
          lastTime: now,
        };
      });
    },
    [updatePage],
  );

  // ---------- detection ----------
  const detect = useCallback(
    async (docId: string, pi: number) => {
      const d = docsRef.current.find((x) => x.id === docId);
      if (!d) return;
      const p = d.pages[pi];
      if (!p) return;
      const key = `${p.id}`;
      if (detecting.current.has(key)) return;
      detecting.current.add(key);
      updatePage(docId, pi, (pg) => ({ ...pg, status: "detecting" }));
      setProgress(0);
      try {
        const regions = await detectRegions(d, p);
        updatePage(docId, pi, (pg) => ({
          ...pg,
          regions: mergeDetectedRegions(pg.regions, regions),
          past: [...pg.past.slice(-49), pg.regions],
          future: [],
          status: "done",
        }));
        say(
          regions.length
            ? `Found ${regions.length} text region${regions.length === 1 ? "" : "s"}. Click any outlined text to edit it, or ask me: replace "old" with "new".`
            : "I couldn't find any text automatically. Use the Draw box tool to mark a region by hand.",
        );
      } catch (e) {
        updatePage(docId, pi, (pg) => ({ ...pg, status: "error" }));
        say(
          "Text detection failed (the OCR engine needs a network connection the first time). You can still draw regions manually.",
        );
        console.error(e);
      } finally {
        detecting.current.delete(key);
      }
    },
    [updatePage, say],
  );

  // Install shortcuts and store links land here: /?panel=skills|launch|editor|drive|gbp|browser
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const panel = (url.searchParams.get("panel") ?? "").toLowerCase();
    if (!panel) return;
    if (panel === "skills") setDrawer("skills");
    else if (panel === "drive" || panel === "gbp" || panel === "browser") setDrawer(panel);
    else if (panel === "launch") setLaunchOpen(true);
    else if (panel === "editor") {
      setTool("draw");
      setTimeout(() => panelRef.current?.scrollIntoView({ block: "center" }), 120);
    }
    url.searchParams.delete("panel");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    if (doc && page && page.status === "idle") detect(doc.id, doc.pageIdx);
  }, [doc?.id, doc?.pageIdx, page?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- opening files ----------
  const openDoc = useCallback(
    (d: Doc) => {
      setDocs((ds) => [d, ...ds]);
      setActiveId(d.id);
      setSelectedId(null);
      setTool("select");
      setZoom(1);
      setCompare(false);
      if (d.truncatedPages)
        say(
          `Opened the first ${d.pages.length} pages. ${d.truncatedPages} additional pages were skipped to limit memory use.`,
        );
    },
    [say],
  );

  const onFiles = useCallback(
    async (files: FileList | File[]) => {
      const f = Array.from(files).find(
        (x) =>
          x.type.startsWith("image/") || x.type === "application/pdf" || /\.pdf$/i.test(x.name),
      );
      if (!f) {
        say("Please choose an image (PNG, JPG, WebP) or a PDF.");
        return;
      }
      setBusy(f.type === "application/pdf" ? "Opening PDF…" : "Opening image…");
      try {
        const d = await docFromFile(f, (s) => setBusy(s));
        openDoc(d);
      } catch (e) {
        say(e instanceof Error ? e.message : "That file couldn't be opened.");
      } finally {
        setBusy(null);
      }
    },
    [openDoc, say],
  );

  useEffect(() => {
    const over = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) {
        e.preventDefault();
        setDropping(true);
      }
    };
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setDropping(false);
    };
    const drop = (e: DragEvent) => {
      e.preventDefault();
      setDropping(false);
      if (e.dataTransfer?.files?.length) onFiles(e.dataTransfer.files);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [onFiles]);

  // ---------- region actions ----------
  const changeRegion = (id: string, patch: Partial<Region>, key: string) => {
    if (!doc) return;
    commit(
      doc.id,
      doc.pageIdx,
      (rs) => rs.map((r) => (r.id === id ? { ...r, edited: true, ...patch } : r)),
      key,
    );
  };

  const regenerate = (id: string) => {
    if (!doc || !page) return;
    commit(doc.id, doc.pageIdx, (rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const a = analyzeRegion(page.base, r, r.text);
        return { ...r, ...a, edited: true, seed: r.seed + 1 };
      }),
    );
    say("Regenerated: re-inpainted the background and re-matched the type style.");
  };

  const resetRegion = (id: string) => {
    if (!doc) return;
    commit(doc.id, doc.pageIdx, (rs) =>
      rs.map((r) => (r.id === id ? { ...r, newText: r.text, edited: false } : r)),
    );
  };

  const deleteRegion = (id: string) => {
    if (!doc) return;
    commit(doc.id, doc.pageIdx, (rs) => rs.filter((r) => r.id !== id));
    setSelectedId(null);
  };

  const eraseRegion = (id: string) => {
    changeRegion(id, { newText: "" }, `${id}:erase`);
    setSelectedId(id);
    setEditPanelOpen(true);
    say("Cleared the selected text area. Review the inpainted background before exporting.");
  };

  const resizeRegion = (id: string, box: Box) => {
    changeRegion(id, box, `${id}:resize`);
  };

  const undo = () => {
    if (!doc || !page || !page.past.length) return;
    updatePage(doc.id, doc.pageIdx, (p) => ({
      ...p,
      regions: p.past[p.past.length - 1] ?? p.regions,
      past: p.past.slice(0, -1),
      future: [p.regions, ...p.future],
      lastKey: "",
    }));
  };
  const redo = () => {
    if (!doc || !page || !page.future.length) return;
    updatePage(doc.id, doc.pageIdx, (p) => ({
      ...p,
      regions: p.future[0] ?? p.regions,
      future: p.future.slice(1),
      past: [...p.past, p.regions],
      lastKey: "",
    }));
  };

  const drawRegion = async (box: Box) => {
    if (!doc || !page) return;
    setBusy("Reading the selected area…");
    try {
      const r = await regionFromBox(page, box);
      commit(doc.id, doc.pageIdx, (rs) => [
        ...rs,
        tool === "erase" ? { ...r, newText: "", edited: true } : r,
      ]);
      setSelectedId(r.id);
      setTool("select");
      say(
        tool === "erase"
          ? "Cleared the selected pixels with a local background reconstruction. Inspect the area before exporting."
          : r.text
            ? `Read “${r.text}”. Type the replacement in the panel.`
            : "Couldn't read any text there – type what you'd like it to say.",
      );
    } finally {
      setBusy(null);
      setTimeout(() => setEditPhase(null), 1200);
    }
  };

  // ---------- chat-style commands ----------
  const runRealtimeChat = async (userText: string) => {
    const userMsg = { id: `u-${Date.now()}`, role: "user" as const, content: userText };
    const assistantId = `a-${Date.now() + 1}`;
    setChatTurns((prev) => [...prev, userMsg, { id: assistantId, role: "assistant", content: "" }]);
    setChatStreaming(true);

    const hasAi = Boolean(
      apiKey.trim() ||
      apiBaseUrl.trim() ||
      (["gateway", "nearai", "abliteration", "server"].includes(provider) && !apiBaseUrl.trim()),
    );
    if (provider === "builtin" || !hasAi) {
      const reply = localAssistantReply(userText);
      setChatTurns((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: reply } : m)),
      );
      setChatStreaming(false);
      return;
    }

    const history: ChatTurn[] = [
      {
        role: "system",
        content: `${VISA_AGENT_INSTRUCTIONS}\n\nFor this request, use the ${visaModeForPrompt(userText) ?? "general"} guidance mode. You may draft SOPs, cover letters, and appeal letters only from user-provided facts. Do not imply legal representation or guaranteed outcomes.`,
      },
      ...chatTurns.slice(-12).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userText },
    ];

    try {
      await streamChatReply(
        history,
        { apiKey, baseUrl: apiBaseUrl, modelId, provider },
        (partial) => {
          setChatTurns((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: partial } : m)),
          );
        },
      );
    } catch (err) {
      const fallback = `অনলাইন সহকারী এখন সংযোগ করতে পারছে না। নিচে অফলাইন নির্দেশনা দেওয়া হলো:\n\n${localAssistantReply(userText)}`;
      setChatTurns((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: fallback } : m)),
      );
    } finally {
      setChatStreaming(false);
    }
  };

  /** Chat-driven editing: the built-in AI maps the message to exact lines, then the page updates live. */
  const runDocEdit = async (t: string): Promise<boolean> => {
    if (!doc) return false;
    const lines = doc.pages
      .flatMap((p, pi) =>
        p.regions.map((r) => ({ id: r.id, page: pi + 1, text: currentText(r).slice(0, 600) })),
      )
      .filter((line) => line.text.trim())
      .slice(0, 800);
    if (!lines.length) return false;
    const userId = `u-${Date.now()}`;
    const assistantId = `a-${Date.now() + 1}`;
    const drop = () =>
      setChatTurns((prev) => prev.filter((m) => m.id !== userId && m.id !== assistantId));
    const answer = (content: string) =>
      setChatTurns((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content } : m)));
    setChatTurns((prev) => [
      ...prev,
      { id: userId, role: "user", content: t },
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setChatStreaming(true);
    setEditPhase("read");
    try {
      setEditPhase("plan");
      const result = await planEdit({ data: { instruction: t, regions: lines, selectedId } }).catch(
        () => null,
      );
      if (!result?.ok) {
        drop();
        return false;
      }
      if (result.plan.intent === "chat") {
        drop();
        setEditPhase(null);
        setChatStreaming(false);
        await runRealtimeChat(t);
        return true;
      }
      setEditPhase("apply");
      const ruler = document.createElement("canvas").getContext("2d");
      const measure = (like: Region, text: string) => {
        if (!ruler) return like.w;
        ruler.font = fontString(like.font, like.size, like.bold, like.italic);
        return Math.max(...text.split("\n").map((line) => ruler.measureText(line).width));
      };
      const applied: AppliedChange[] = [];
      let firstPage = -1;
      doc.pages.forEach((p, pi) => {
        const ids = new Set(p.regions.map((r) => r.id));
        const ops = result.plan.operations.filter((op) => ids.has(op.regionId));
        if (!ops.length) return;
        const out = applyOps(p.regions, ops, {
          measure,
          newId: () => uid("r"),
          pageHeight: p.height,
        });
        if (!out.applied.length) return;
        if (firstPage < 0) firstPage = pi;
        applied.push(...out.applied);
        commit(doc.id, pi, () => out.regions);
      });
      if (applied.length) {
        if (firstPage !== doc.pageIdx)
          setDocs((ds) => ds.map((d) => (d.id === doc.id ? { ...d, pageIdx: firstPage } : d)));
        setSelectedId(applied[0]!.id);
        setEditPhase("done");
        answer(summarizeChanges(applied));
      } else {
        setEditPhase(null);
        answer(
          result.plan.reply ||
            "ডকুমেন্টে কোনো পরিবর্তন করা হয়নি। কোন লেখাটি বদলাতে, যোগ করতে বা মুছতে চান তা নির্দিষ্ট করে লিখুন।",
        );
      }
      return true;
    } finally {
      setChatStreaming(false);
      setTimeout(() => setEditPhase(null), 1400);
    }
  };

  useEffect(() => {
    const box = editChatRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [chatTurns]);

  const handlePrompt = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    if (/^(drive|google drive|docs)$/i.test(t)) {
      setDrawer("drive");
      return;
    }
    if (/^(gbp|business profile)$/i.test(t)) {
      setDrawer("gbp");
      return;
    }
    if (/^(browser|cloud browser|computer)$/i.test(t)) {
      setDrawer("browser");
      return;
    }
    if (/^(skills?|capabilit(y|ies)|knowledge)$/i.test(t)) {
      setDrawer("skills");
      return;
    }
    if (!doc) {
      await runRealtimeChat(t);
      return;
    }
    let localMiss: string | null = null;
    if (/^undo$/i.test(t)) return undo();
    if (/^redo$/i.test(t)) return redo();
    if (/^(re-?detect|scan|detect)/i.test(t)) return void detect(doc.id, doc.pageIdx);
    if (/^(reset|revert)/i.test(t)) {
      commit(doc.id, doc.pageIdx, (rs) =>
        rs.map((r) => ({ ...r, newText: r.text, edited: false })),
      );
      return say("Reverted every edit on this page.");
    }
    if (/^(export|download|save)/i.test(t)) {
      exportDoc(doc, doc.kind === "pdf" ? "pdf" : "png");
      return say("Exporting your edited file…");
    }
    // local, instant prompt edits: case changes and removals, every page
    if (/\b(uppercase|upper case|capitali[sz]e all|all caps)\b/i.test(t)) {
      commit(doc.id, doc.pageIdx, (rs) =>
        rs.map((r) => ({
          ...r,
          newText: (r.edited ? r.newText : r.text).toUpperCase(),
          edited: true,
        })),
      );
      return say("Set this page to uppercase. Say the page number to change another.");
    }
    if (/\b(lowercase|lower case|small letters)\b/i.test(t)) {
      commit(doc.id, doc.pageIdx, (rs) =>
        rs.map((r) => ({
          ...r,
          newText: (r.edited ? r.newText : r.text).toLowerCase(),
          edited: true,
        })),
      );
      return say("Set this page to lowercase.");
    }
    const del = t.match(
      /^(?:please\s+)?(?:erase|remove|delete|clear)\s+(?:the\s+)?(?:text\s+)?["“'‘]?(.+?)["”'’]?$/i,
    );
    if (del && !/^(this|that|page|selection|region)$/i.test(del[1] ?? "")) {
      const needle = (del[1] ?? "").toLowerCase();
      let n = 0;
      doc.pages.forEach((p, pi) => {
        const hits = p.regions.filter(
          (r) =>
            (!selectedId || r.id === selectedId) &&
            (r.edited ? r.newText : r.text).toLowerCase().includes(needle),
        );
        if (!hits.length) return;
        n += hits.length;
        commit(doc.id, pi, (rs) =>
          rs.map((r) =>
            hits.some((h) => h.id === r.id) ? { ...r, newText: "", edited: true } : r,
          ),
        );
      });
      if (n) return say(`Cleared ${n} matching region${n === 1 ? "" : "s"}.`);
      localMiss = `Nothing on the document matches "${del[1]}".`;
    }
    const m = t.match(
      /^(?:please\s+)?(?:replace|change|swap|edit)\s+["“'‘]?(.+?)["”'’]?\s+(?:with|to|by|into)\s+["“'‘]?(.+?)["”'’]?$/i,
    );
    if (m) {
      const [, from = "", to = ""] = m;
      const findRe = new RegExp(esc(from), "i");
      const replaceRe = new RegExp(esc(from), "gi");
      let count = 0;
      let firstId: string | null = null;
      let firstPage = -1;
      doc.pages.forEach((p, pi) => {
        const hits = p.regions.filter(
          (r) => (!selectedId || r.id === selectedId) && findRe.test(r.edited ? r.newText : r.text),
        );
        if (!hits.length) return;
        count += hits.length;
        if (firstPage < 0) {
          firstPage = pi;
          firstId = hits[0]!.id;
        }
        commit(doc.id, pi, (rs) =>
          rs.map((r) => {
            const cur = r.edited ? r.newText : r.text;
            return findRe.test(cur)
              ? { ...r, newText: cur.replace(replaceRe, to), edited: true }
              : r;
          }),
        );
      });
      if (count) {
        if (firstPage >= 0 && firstPage !== doc.pageIdx)
          setDocs((ds) => ds.map((d) => (d.id === doc.id ? { ...d, pageIdx: firstPage } : d)));
        setSelectedId(firstId);
        say(
          `Done – replaced “${from}” with “${to}” in ${count} place${count === 1 ? "" : "s"}, inpainting the original glyphs.`,
        );
        return;
      }
      localMiss = `I couldn't find “${from}” in the detected text. Check the spelling or pick a region manually.`;
    }
    if (
      /\b(?:invent|fabricate|fake|forge|add|create|make|mark)\b.{0,80}\b(?:approval|approved|visa|passport|bank|salary|signature|stamp|account|balance)\b/i.test(
        t,
      )
    ) {
      say(
        "I can't create or falsify approvals, identity details, bank data, signatures, or other document facts.",
      );
      return;
    }
    // Everything else is read by the built-in AI: it edits the document or answers the question.
    if (await runDocEdit(t)) return;
    if (
      visaModeForPrompt(t) ||
      /\b(visa|immigration|embassy|attestation|apostille|BDT|IELTS|resume|CV|PCC|BMET)\b/i.test(t)
    ) {
      await runRealtimeChat(t);
      return;
    }
    if (localMiss) return say(localMiss);
    if (!apiKey && !apiBaseUrl.trim() && provider !== "gateway") {
      say(
        "For natural-language edits or translation, configure an AI provider in settings. Simple “replace … with …” commands work without AI.",
      );
      return;
    }
    setBusy("Preparing a constrained document edit…");
    setEditPhase("read");
    try {
      const allRegions = doc.pages
        .flatMap((p) => p.regions)
        .filter((region) => !selectedId || region.id === selectedId);
      setEditPhase("plan");
      const changes = await requestDocumentEdits(apiKey, t, allRegions, {
        baseUrl: apiBaseUrl,
        modelId,
        provider,
      });
      if (!changes.length) {
        say(
          "No safe edits were returned. Nothing was changed. Try a request that edits or translates text already detected in the document.",
        );
        return;
      }
      setEditPhase("apply");
      let first: { page: number; id: string } | null = null;
      for (const p of doc.pages) {
        const pageChanges = changes.filter((change) =>
          p.regions.some((r) => r.id === change.regionId),
        );
        if (!pageChanges.length) continue;
        if (!first) first = { page: p.index, id: pageChanges[0]!.regionId };
        commit(doc.id, p.index, (rs) =>
          rs.map((r) => {
            const change = pageChanges.find((item) => item.regionId === r.id);
            return change ? { ...r, newText: change.text, edited: true } : r;
          }),
        );
      }
      if (first) {
        if (first.page !== doc.pageIdx)
          setDocs((ds) => ds.map((d) => (d.id === doc.id ? { ...d, pageIdx: first!.page } : d)));
        setSelectedId(first.id);
      }
      setEditPhase("done");
      setTimeout(() => setEditPhase(null), 900);
      say(
        `Applied ${changes.length} suggested edit${changes.length === 1 ? "" : "s"}. Review each change before exporting.`,
      );
    } catch (error) {
      say(
        error instanceof Error
          ? error.message
          : "The Coarena request failed. No edits were applied.",
      );
    } finally {
      setBusy(null);
    }
  };

  // On a phone the edit panel sits below the page, so bring it into view when a region is picked.
  useEffect(() => {
    if (selectedId && window.innerWidth < 1024)
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedId]);

  const setPageIdx = (i: number) => {
    if (!doc) return;
    setDocs((ds) =>
      ds.map((d) =>
        d.id === doc.id ? { ...d, pageIdx: Math.max(0, Math.min(d.pages.length - 1, i)) } : d,
      ),
    );
    setSelectedId(null);
  };

  const goHome = () => {
    setActiveId(null);
    setSelectedId(null);
    setMsg(null);
    setChatTurns([]);
  };

  // keyboard shortcuts
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = ["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (e.key === "Escape") {
        setSelectedId(null);
        setTool("select");
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const saveSettings = () => {
    const cleanKey = keyDraft.trim();
    const cleanBase = baseUrlDraft.trim();
    const cleanModel = modelDraft.trim();
    try {
      if (cleanKey) localStorage.setItem("visahobe.coarena-key", cleanKey);
      else localStorage.removeItem("visahobe.coarena-key");
      if (cleanBase) localStorage.setItem("visahobe.coarena-base-url", cleanBase);
      else localStorage.removeItem("visahobe.coarena-base-url");
      if (cleanModel) localStorage.setItem("visahobe.coarena-model", cleanModel);
      else localStorage.removeItem("visahobe.coarena-model");
      localStorage.setItem("visahobe.ai-provider", providerDraft);
    } catch {
      say("Browser storage is unavailable. The API key was not saved.");
      return;
    }
    setApiKey(cleanKey);
    setApiBaseUrl(cleanBase);
    setModelId(cleanModel);
    setProvider(providerDraft);
    setOcrLanguage(ocrLanguage);
    setLastSavedAt(Date.now());
    setSettingsOpen(false);
    say(
      cleanKey || cleanBase
        ? "Settings saved on this device."
        : "API key removed from this device.",
    );
  };

  const checkApiKey = async () => {
    setKeyCheck("Checking AI connection and available models…");
    setLoadingModels(true);
    try {
      const list = await fetchCoarenaModels(keyDraft.trim(), baseUrlDraft.trim(), providerDraft);
      setModels(list);
      if (!modelDraft && list.length) {
        const firstFree = list.find((m) => m.free);
        if (firstFree) setModelDraft(firstFree.id);
      }
      await verifyCoarenaKey(keyDraft.trim(), baseUrlDraft.trim(), providerDraft);
      setKeyCheck(
        `Connection successful · ${list.length} model${list.length === 1 ? "" : "s"} loaded.`,
      );
    } catch (error) {
      setKeyCheck(error instanceof Error ? error.message : "Could not verify key.");
    } finally {
      setLoadingModels(false);
    }
  };

  const editedTotal = doc
    ? doc.pages.reduce((a, p) => a + p.regions.filter((r) => r.edited).length, 0)
    : 0;

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden text-g-ink">
      <Background />
      <Sidebar
        open={sideOpen}
        setOpen={setSideOpen}
        docs={docs}
        activeId={activeId}
        onSelect={(id) => {
          setActiveId(id);
          setSelectedId(null);
          if (window.innerWidth < 768) setSideOpen(false);
        }}
        onNew={goHome}
        onSettings={() => {
          setKeyDraft(apiKey);
          setBaseUrlDraft(apiBaseUrl);
          setModelDraft(modelId);
          setProviderDraft(provider);
          setSettingsOpen(true);
        }}
        onAgent={() => setAgentOpen(true)}
        onDrive={() => {
          setDrawer("drive");
          if (window.innerWidth < 768) setSideOpen(false);
        }}
        onGbp={() => {
          setDrawer("gbp");
          if (window.innerWidth < 768) setSideOpen(false);
        }}
        onBrowser={() => {
          setDrawer("browser");
          if (window.innerWidth < 768) setSideOpen(false);
        }}
        onSkills={() => {
          setDrawer("skills");
          if (window.innerWidth < 768) setSideOpen(false);
        }}
        onHelp={() =>
          say(
            "Upload a PDF or image, select a detected region or draw a box, then edit. Re-detection now preserves edited regions. Configure multilingual OCR and Coarena in Profile & settings.",
          )
        }
      />

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="safe-pt flex h-16 shrink-0 items-center gap-2 px-3 sm:px-5">
          <button
            onClick={() => setSideOpen(true)}
            className="grid h-11 w-11 place-items-center rounded-full text-g-sub transition hover:bg-white/70 md:hidden"
            aria-label="Menu"
          >
            <Menu size={22} />
          </button>
          <button
            onClick={goHome}
            className="flex items-center gap-2 rounded-full px-3 py-1.5 transition hover:bg-white/70"
          >
            <span className="text-[22px] font-semibold tracking-tight text-g-ink">VisaHOBe</span>
          </button>

          {doc && (
            <div className="ml-2 hidden min-w-0 items-center gap-2 text-sm text-g-sub sm:flex">
              {doc.kind === "pdf" ? <FileText size={16} /> : <ImageIcon size={16} />}
              <span className="max-w-[260px] truncate">{doc.name}</span>
            </div>
          )}
          <div className="flex-1" />
          {doc && (
            <div className="relative">
              <button
                onClick={() => {
                  setExportPages(doc.pages.map((_, i) => i));
                  setExportMode("flattened");
                  setExportOpen((v) => !v);
                }}
                className="flex h-10 items-center gap-2 rounded-full bg-g-ink px-5 text-sm font-medium text-white transition hover:shadow-lg active:scale-95"
              >
                <Download size={16} /> Export{" "}
                {editedTotal > 0 && (
                  <span className="rounded-full bg-white/20 px-1.5 text-xs">{editedTotal}</span>
                )}{" "}
                <ChevronDown size={14} />
              </button>
              {exportOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setExportOpen(false)} />
                  <div className="pop-in absolute right-0 top-12 z-40 w-[min(22rem,calc(100vw-2rem))] origin-top-right rounded-2xl bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,.18)] ring-1 ring-black/5">
                    <div className="text-sm font-semibold">Export pages</div>
                    <div className="mt-2 max-h-36 space-y-1 overflow-y-auto">
                      {doc.pages.map((p, i) => (
                        <label
                          key={p.id}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-g-hover"
                        >
                          <input
                            type="checkbox"
                            checked={exportPages.includes(i)}
                            onChange={(e) =>
                              setExportPages((old) =>
                                e.target.checked
                                  ? [...old, i].sort((a, b) => a - b)
                                  : old.filter((v) => v !== i),
                              )
                            }
                          />
                          Page {i + 1}
                          {p.regions.some((r) => r.edited) ? (
                            <span className="ml-auto text-xs text-emerald-700">edited</span>
                          ) : null}
                        </label>
                      ))}
                    </div>
                    <div className="mt-3 border-t border-black/10 pt-3 text-xs font-medium uppercase tracking-wide text-g-sub">
                      PDF output
                    </div>
                    <label className="mt-2 flex cursor-pointer gap-2 text-sm">
                      <input
                        type="radio"
                        checked={exportMode === "flattened"}
                        onChange={() => setExportMode("flattened")}
                      />{" "}
                      Flattened page image
                    </label>
                    <label className="mt-2 flex cursor-pointer gap-2 text-sm">
                      <input
                        type="radio"
                        checked={exportMode === "text-overlay"}
                        onChange={() => setExportMode("text-overlay")}
                      />{" "}
                      Selectable replacement text
                    </label>
                    {exportMode === "text-overlay" && (
                      <p className="mt-1 pl-6 text-xs leading-4 text-g-sub">
                        Replacement text is vector/selectable; page artwork and original text remain
                        rasterized.
                      </p>
                    )}
                    <div className="mt-4 flex gap-2">
                      <button
                        disabled={!exportPages.length}
                        onClick={() => {
                          void exportDoc(doc, "pdf", {
                            pageIndices: exportPages,
                            mode: exportMode,
                          }).catch((e) => say(e.message));
                          setExportOpen(false);
                        }}
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-g-ink px-3 py-2 text-sm text-white disabled:opacity-40"
                      >
                        <FileText size={16} /> Export PDF
                      </button>
                      <button
                        onClick={() => {
                          void exportDoc(doc, "png", { pageIndices: [doc.pageIdx] });
                          setExportOpen(false);
                        }}
                        className="flex items-center justify-center gap-2 rounded-full bg-g-surface px-3 py-2 text-sm hover:bg-g-hover"
                      >
                        <ImageIcon size={16} /> PNG
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          <span
            className="hidden items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-medium text-g-sub ring-1 ring-black/5 backdrop-blur sm:inline-flex"
            title={
              lastSavedAt
                ? `Saved locally at ${new Date(lastSavedAt).toLocaleTimeString()}`
                : "Local real-time mode"
            }
          >
            <span className="live-dot" aria-hidden="true" />
            Live
          </span>
          <button
            onClick={() => setLaunchOpen(true)}
            aria-label="Launch dashboard"
            title="Launch dashboard"
            className="rounded-full px-2 py-2 text-xs font-medium text-g-sub hover:bg-white/70 sm:px-3"
          >
            Launch
          </button>
          <button
            onClick={() => {
              setKeyDraft(apiKey);
              setBaseUrlDraft(apiBaseUrl);
              setModelDraft(modelId);
              setProviderDraft(provider);
              setSettingsOpen(true);
            }}
            aria-label="Profile and API settings"
            title="Profile and API settings"
            className="tactile grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#4285f4] via-[#9b72cb] to-[#d96570] text-sm font-medium text-white shadow-sm hover:scale-105"
          >
            R
          </button>
        </header>

        {!doc || !page ? (
          <Landing
            onSubmit={handlePrompt}
            onFiles={onFiles}
            onPickImage={() => landingImg.current?.click()}
            onPickPdf={() => landingPdf.current?.click()}
            onSkills={() => setDrawer("skills")}
            disabled={!!busy || chatStreaming}
            chatTurns={chatTurns}
            chatStreaming={chatStreaming}
          />
        ) : (
          <div className="thin-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-hidden overscroll-contain px-3 pb-0 sm:px-5 lg:flex-row lg:overflow-visible">
            {/* stage column */}
            <section className="relative flex min-h-0 min-w-0 flex-1 flex-col lg:shrink lg:flex-col">
              <div className="no-scrollbar mb-2 flex max-w-full flex-nowrap items-center gap-0.5 self-center overflow-x-auto rounded-full sm:gap-1.5 bg-white/85 px-2 py-1.5 shadow-[0_2px_12px_rgba(60,64,67,.14)] ring-1 ring-black/5 backdrop-blur-xl">
                <IconBtn
                  onClick={() => setSideOpen((v) => !v)}
                  label={sideOpen ? "Hide navigation" : "Show navigation"}
                >
                  <PanelLeft size={17} />
                </IconBtn>
                <ToolBtn
                  active={tool === "select"}
                  onClick={() => setTool("select")}
                  label="Select / Region"
                >
                  <MousePointer2 size={17} />
                </ToolBtn>
                <ToolBtn
                  active={tool === "restyle"}
                  onClick={() => {
                    setTool("restyle");
                    setEditPanelOpen(true);
                  }}
                  label="Restyle"
                >
                  <Wand2 size={17} />
                </ToolBtn>
                <ToolBtn
                  active={tool === "resize"}
                  onClick={() => setTool("resize")}
                  label="Resize / aspect ratio"
                >
                  <Maximize2 size={17} />
                </ToolBtn>
                <ToolBtn
                  active={tool === "erase"}
                  onClick={() => setTool("erase")}
                  label="Erase / clean background"
                >
                  <X size={17} />
                </ToolBtn>
                <ToolBtn
                  active={tool === "describe"}
                  onClick={() => {
                    setTool("describe");
                    setEditPanelOpen(true);
                  }}
                  label="Describe to edit"
                >
                  <Sparkle size={17} />
                </ToolBtn>
                <ToolBtn
                  active={tool === "draw"}
                  onClick={() => setTool("draw")}
                  label="Draw selection"
                >
                  <SquareDashed size={17} />
                </ToolBtn>
                <IconBtn
                  onClick={() => setSelectOpen((open) => !open)}
                  label={selectOpen ? "Hide section cards" : "Show section cards"}
                >
                  <PanelLeft size={17} />
                </IconBtn>
                <Sep />
                <IconBtn onClick={undo} disabled={!page.past.length} label="Undo">
                  <Undo2 size={17} />
                </IconBtn>
                <IconBtn onClick={redo} disabled={!page.future.length} label="Redo">
                  <Redo2 size={17} />
                </IconBtn>
                <Sep />
                <button
                  onPointerDown={() => setCompare(true)}
                  onPointerUp={() => setCompare(false)}
                  onPointerLeave={() => setCompare(false)}
                  className={cn(
                    "flex h-10 shrink-0 select-none items-center gap-1.5 rounded-full px-2.5 text-sm transition sm:h-9 sm:px-3",
                    compare ? "bg-g-active text-[#041e49]" : "text-g-ink hover:bg-g-hover",
                  )}
                  title="Hold to see the original"
                >
                  <Eye size={17} /> <span className="hidden sm:inline">Hold to compare</span>
                </button>
                <Sep />
                <IconBtn
                  onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                  label="Zoom out"
                >
                  <ZoomOut size={17} />
                </IconBtn>
                <button
                  onClick={() => setZoom(1)}
                  className="h-10 w-10 shrink-0 text-center text-xs tabular-nums text-g-sub hover:text-g-ink sm:h-9 sm:w-12"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <IconBtn
                  onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                  label="Zoom in"
                >
                  <ZoomIn size={17} />
                </IconBtn>
                <IconBtn onClick={() => setZoom(1)} label="Fit to screen">
                  <Maximize2 size={17} />
                </IconBtn>
                <IconBtn
                  onClick={() => setPdfChatOpen((v) => !v)}
                  label={pdfChatOpen ? "Hide PDF chat" : "Ask this PDF"}
                >
                  <MessageSquareText size={17} />
                </IconBtn>
                <IconBtn
                  onClick={() => setEditPanelOpen((v) => !v)}
                  label={editPanelOpen ? "Hide editor" : "Show editor"}
                >
                  <PanelRight size={17} />
                </IconBtn>
              </div>

              <div className="animate-gemini-wave relative min-h-[220px] min-w-0 flex-1 overflow-hidden rounded-3xl bg-white/45 ring-1 ring-black/5 backdrop-blur-2xl">
                <Stage
                  key={page.id}
                  page={page}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  onSelect={(id) => {
                    setSelectedId(id);
                    if (id) setEditPanelOpen(true);
                  }}
                  compare={compare}
                  zoom={zoom}
                  onZoom={setZoom}
                  tool={tool}
                  onDraw={drawRegion}
                  onErase={eraseRegion}
                  onResize={resizeRegion}
                />
                <PdfChatPanel
                  open={pdfChatOpen}
                  onClose={() => setPdfChatOpen(false)}
                  pages={pdfPages}
                  onJump={(n) => {
                    const target = doc?.pages?.[n - 1];
                    if (target) setPageIdx(n - 1);
                  }}
                />
                <div
                  className="absolute left-3 top-1/2 z-30 hidden -translate-y-1/2 md:flex flex-col gap-1 rounded-2xl border border-white/50 bg-white/75 p-1.5 shadow-xl backdrop-blur-2xl"
                  aria-label="Canvas tool dock"
                >
                  <ToolBtn
                    active={tool === "select"}
                    onClick={() => setTool("select")}
                    label="Select / Region"
                  >
                    <MousePointer2 size={17} />
                  </ToolBtn>
                  <ToolBtn
                    active={tool === "restyle"}
                    onClick={() => {
                      setTool("restyle");
                      setEditPanelOpen(true);
                    }}
                    label="Restyle"
                  >
                    <Wand2 size={17} />
                  </ToolBtn>
                  <ToolBtn
                    active={tool === "resize"}
                    onClick={() => setTool("resize")}
                    label="Resize / Aspect ratio"
                  >
                    <Maximize2 size={17} />
                  </ToolBtn>
                  <ToolBtn
                    active={tool === "erase"}
                    onClick={() => setTool("erase")}
                    label="Erase / Clean background"
                  >
                    <X size={17} />
                  </ToolBtn>
                  <ToolBtn
                    active={tool === "describe"}
                    onClick={() => {
                      setTool("describe");
                      setEditPanelOpen(true);
                    }}
                    label="Describe to Edit"
                  >
                    <Sparkle size={17} />
                  </ToolBtn>
                  <ToolBtn
                    active={tool === "draw"}
                    onClick={() => setTool("draw")}
                    label="Draw / Lasso region"
                  >
                    <SquareDashed size={17} />
                  </ToolBtn>
                </div>
                {selectOpen && (
                  <aside
                    className="gemini-select-drawer absolute bottom-3 left-14 top-3 z-20 flex w-[min(216px,60vw)] flex-col overflow-hidden rounded-2xl border border-white/50 bg-white/80 p-3 shadow-xl backdrop-blur-2xl"
                    aria-label="Detected sections"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-g-ink">Select</h3>
                        <p className="text-[11px] text-g-sub">
                          {page.regions.length} OCR text regions
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectOpen(false)}
                        aria-label="Collapse section cards"
                        className="rounded-full p-1.5 hover:bg-black/5"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <div className="thin-scroll space-y-2 overflow-y-auto pr-0.5">
                      {page.regions.map((region, index) => {
                        const label = /\b(signature|signed)\b/i.test(region.text)
                          ? "Signature"
                          : /\b(qr|barcode)\b/i.test(region.text)
                            ? "QR / Barcode"
                            : /\b(seal|stamp)\b/i.test(region.text)
                              ? "Seal / Stamp"
                              : /\b(applicant|name|passport)\b/i.test(region.text)
                                ? "Applicant section"
                                : /\b(table|permit|salary|employer)\b/i.test(region.text)
                                  ? "Document details"
                                  : `Text section ${index + 1}`;
                        return (
                          <button
                            key={region.id}
                            onMouseEnter={() => setHoveredId(region.id)}
                            onMouseLeave={() => setHoveredId(null)}
                            onFocus={() => setHoveredId(region.id)}
                            onBlur={() => setHoveredId(null)}
                            onClick={() => {
                              setSelectedId(region.id);
                              setEditPanelOpen(true);
                              setTool("select");
                            }}
                            className={cn(
                              "w-full rounded-xl border p-1.5 text-left transition",
                              selectedId === region.id
                                ? "border-blue-500 bg-blue-50/80"
                                : "border-black/5 bg-white/70 hover:border-blue-300 hover:bg-white",
                            )}
                          >
                            <RegionCardPreview page={page} region={region} />
                            <span className="mt-1 block truncate px-1 text-xs font-medium text-g-ink">
                              {label}
                            </span>
                            <span className="block truncate px-1 pb-0.5 text-[10px] text-g-sub">
                              {region.text || "Selected area"}
                            </span>
                          </button>
                        );
                      })}
                      {!page.regions.length && (
                        <p className="rounded-xl bg-white/70 p-3 text-xs leading-5 text-g-sub">
                          No text regions yet. Run OCR or draw a region to add one.
                        </p>
                      )}
                    </div>
                  </aside>
                )}
                {tool === "resize" && selectedId && (
                  <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-full border border-white/60 bg-white/80 p-1 text-xs text-g-ink shadow-lg backdrop-blur-2xl">
                    {selectedId && <span className="px-2">Ratio</span>}
                    {(["1:1", "4:3", "16:9"] as const).map((ratio) => (
                      <button
                        key={ratio}
                        disabled={!selectedId}
                        onClick={() => {
                          const r = page.regions.find((item) => item.id === selectedId);
                          if (!r) return;
                          const rw = ratio === "1:1" ? 1 : ratio === "4:3" ? 4 / 3 : 16 / 9;
                          changeRegion(
                            r.id,
                            { w: Math.max(8, r.h * rw), fit: true },
                            `${r.id}:resize`,
                          );
                        }}
                        className="rounded-full px-2.5 py-1.5 hover:bg-black/5 disabled:opacity-40"
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                )}
                {doc.pages.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/90 px-1.5 py-1 shadow-lg ring-1 ring-black/5 backdrop-blur">
                    <IconBtn
                      onClick={() => setPageIdx(doc.pageIdx - 1)}
                      disabled={doc.pageIdx === 0}
                      label="Previous page"
                    >
                      <ChevronLeft size={18} />
                    </IconBtn>
                    <span className="px-2 text-sm tabular-nums text-g-ink">
                      {doc.pageIdx + 1} / {doc.pages.length}
                    </span>
                    <IconBtn
                      onClick={() => setPageIdx(doc.pageIdx + 1)}
                      disabled={doc.pageIdx === doc.pages.length - 1}
                      label="Next page"
                    >
                      <ChevronRight size={18} />
                    </IconBtn>
                  </div>
                )}
              </div>

              <div className="safe-pb sticky bottom-0 z-20 mx-[-0.75rem] mt-2 w-[calc(100%+1.5rem)] shrink-0 bg-white/85 px-3 pt-2 backdrop-blur-2xl sm:mx-[-1.25rem] sm:w-[calc(100%+2.5rem)] sm:px-5 lg:mx-auto lg:mt-3 lg:w-full lg:max-w-3xl lg:bg-transparent lg:px-0 lg:pt-0 lg:backdrop-blur-none">
                {msg && (
                  <div className="fade-up mb-2 flex items-start gap-3 rounded-2xl bg-white/90 px-4 py-3 text-sm leading-6 text-g-ink shadow-[0_2px_14px_rgba(60,64,67,.12)] ring-1 ring-black/5 backdrop-blur-xl">
                    <span className="mt-0.5 shrink-0">
                      <Sparkle size={18} />
                    </span>
                    <span className="flex-1">{msg}</span>
                    <button
                      onClick={() => setMsg(null)}
                      className="text-g-sub hover:text-g-ink"
                      aria-label="Dismiss"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
                {chatTurns.length > 0 && (
                  <div
                    ref={editChatRef}
                    className="thin-scroll mb-2 max-h-56 space-y-2 overflow-y-auto rounded-2xl bg-white/65 p-3 ring-1 ring-black/5"
                  >
                    {chatTurns.slice(-6).map((turn) => (
                      <div
                        key={turn.id}
                        className={cn(
                          "rounded-xl px-3 py-2 text-sm leading-5",
                          turn.role === "user"
                            ? "ml-auto max-w-[88%] bg-g-ink text-white"
                            : "mr-auto max-w-[96%] bg-white text-g-ink shadow-sm",
                        )}
                      >
                        {turn.role === "assistant" && (
                          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-g-blue">
                            VisaMOTion
                          </div>
                        )}
                        {turn.content ? (
                          turn.role === "assistant" ? (
                            <AnimatedReply
                              text={turn.content}
                              animate={turn.id === chatTurns[chatTurns.length - 1]?.id}
                            />
                          ) : (
                            turn.content
                          )
                        ) : (
                          <span className="text-g-sub">উত্তর তৈরি হচ্ছে…</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <Composer
                  placeholder='Ask VisaHOBe… e.g. replace "Austin" with "Denver"'
                  onSubmit={handlePrompt}
                  onFiles={onFiles}
                  disabled={!!busy}
                />
              </div>
            </section>

            {/* side panel */}
            {editPanelOpen && (
              <div
                className="fixed inset-0 z-30 bg-black/25 backdrop-blur-[2px] lg:hidden"
                onClick={() => setEditPanelOpen(false)}
                aria-hidden="true"
              />
            )}
            <aside
              ref={panelRef}
              className={cn(
                "fixed inset-y-0 right-0 z-40 h-[100dvh] w-[min(360px,92vw)] scroll-mt-2 overflow-hidden rounded-l-3xl bg-white/90 shadow-2xl ring-1 ring-black/5 backdrop-blur-xl transition-transform duration-300 lg:relative lg:inset-auto lg:z-10 lg:h-auto lg:min-h-0 lg:rounded-3xl lg:shadow-[0_2px_20px_rgba(60,64,67,.12)]",
                editPanelOpen
                  ? "translate-x-0 lg:w-[360px] lg:flex-none"
                  : "translate-x-full lg:w-0 lg:shrink-0 lg:overflow-hidden",
              )}
            >
              <EditPanel
                page={page}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onChange={changeRegion}
                onRegenerate={regenerate}
                onReset={resetRegion}
                onDelete={deleteRegion}
                onRedetect={() => detect(doc.id, doc.pageIdx)}
              />
            </aside>
          </div>
        )}
      </main>

      <input
        ref={landingImg}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={landingPdf}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {page?.status === "detecting" && (
        <div className="fade-up pointer-events-none fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-g-ink px-5 py-2.5 text-sm text-white shadow-xl">
          <Sparkle size={16} spin /> Reading text…{" "}
          {progress > 0 && progress < 1 ? `${Math.round(progress * 100)}%` : ""}
        </div>
      )}
      {busy && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-white/50 backdrop-blur-sm">
          <div className="pop-in flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-3 rounded-full bg-white px-6 py-3 text-sm shadow-xl ring-1 ring-black/5">
              <Sparkle size={20} spin /> {busy}
            </div>
            {editPhase && (
              <div className="edit-rail" role="status" aria-live="polite">
                <span className="edit-rail-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                {phaseLabel(editPhase)}
              </div>
            )}
          </div>
        </div>
      )}
      {dropping && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-white/70 backdrop-blur-md">
          <div className="pop-in rounded-[32px] border-2 border-dashed border-g-blue bg-white/80 px-14 py-12 text-center">
            <Sparkle size={40} />
            <div className="mt-3 text-xl text-g-ink">Drop an image or PDF to edit</div>
          </div>
        </div>
      )}
      <WorkspaceDrawers
        kind={drawer}
        onClose={() => setDrawer(null)}
        onUsePrompt={(promptText) => {
          void handlePrompt(promptText);
        }}
      />
      {launchOpen && <LaunchDashboard onClose={() => setLaunchOpen(false)} provider={provider} />}
      {agentOpen && (
        <AgentHub
          state={agentState}
          setState={setAgentState}
          apiKey={apiKey}
          apiBaseUrl={apiBaseUrl}
          modelId={modelId}
          provider={provider}
          documentText={agentDocumentText}
          onClose={() => setAgentOpen(false)}
        />
      )}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/30 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            className="sheet-up liquid-glass-strong thin-scroll max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-6 safe-pb sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="settings-title" className="text-xl font-semibold">
                  Profile & settings
                </h2>
                <p className="mt-1 text-sm text-g-sub">
                  Use the built-in offline assistant, or optionally connect NEAR AI/Abliteration.
                </p>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="rounded-full p-2 hover:bg-g-hover"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-white/70 p-1 ring-1 ring-black/5">
              {(["server", "builtin", "nearai", "abliteration"] as AiProvider[]).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => {
                    setProviderDraft(choice);
                    setBaseUrlDraft("");
                    setModelDraft("");
                    setModels([]);
                    setKeyCheck(null);
                  }}
                  className={cn(
                    "tactile rounded-full py-2 text-xs font-medium",
                    providerDraft === choice
                      ? "bg-g-ink text-white shadow-sm"
                      : "text-g-sub hover:text-g-ink",
                  )}
                >
                  {choice === "server"
                    ? "Free · Auto"
                    : choice === "builtin"
                      ? "Built-in (offline)"
                      : choice === "nearai"
                        ? "NEAR AI"
                        : "Abliteration"}
                </button>
              ))}
            </div>
            {providerDraft === "builtin" ? (
              <div className="mt-4 rounded-xl bg-g-surface px-3 py-3 text-sm leading-5">
                Built-in offline assistant: no API key, provider connection, or usage fee. It can
                organize information you provide and run local OCR/text edits, but it does not
                generate open-ended model responses or verify live immigration rules.
              </div>
            ) : null}
            {providerDraft === "server" ? (
              <div className="mt-4 space-y-2 rounded-xl bg-g-surface px-3 py-3 text-sm leading-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    Auto-fallback (free OpenCode &amp; uncensored)
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    FREE
                  </span>
                </div>
                <p className="text-xs text-g-sub">
                  No key needed in this browser. The server tries free models first and rotates keys
                  automatically: DeepSeek V4.1 Flash Free, LongCat 2.5 Preview Free, Dolphin 3.0
                  (uncensored), Hermes 3 405B (unrestricted), then Kimi K3 and the other free
                  routes.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {["FREE", "UNCENSORED", "UNRESTRICTED", "AUTO-FALLBACK"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-g-sub ring-1 ring-black/5"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            {providerDraft === "nearai" || providerDraft === "abliteration" ? (
              <div className="mt-4 rounded-xl bg-g-surface px-3 py-3 text-sm leading-5">
                <div className="font-medium">Server-side API key</div>
                <p className="mt-1 text-xs text-g-sub">
                  Add {providerDraft === "nearai" ? "NEAR_AI_API_KEY" : "ABLITERATION_API_KEY"} to
                  the hosting environment. The key stays on the server and is never stored in this
                  browser.
                </p>
              </div>
            ) : providerDraft !== "builtin" && providerDraft !== "server" ? (
              <label className="mt-4 block text-sm font-medium">
                Provider API key
                <input
                  type="password"
                  autoComplete="off"
                  value={keyDraft}
                  onChange={(e) => {
                    setKeyDraft(e.target.value);
                    setKeyCheck(null);
                  }}
                  placeholder="Paste your API key"
                  className="mt-2 w-full rounded-xl border border-black/15 px-3 py-2.5 font-mono text-sm outline-none focus:border-g-blue focus:ring-2 focus:ring-g-blue/20"
                />
              </label>
            ) : null}
            <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900">
              {providerDraft === "server"
                ? "Free route: the request goes to this deployment's own /api/chat chain, which runs the free OpenCode and OpenRouter models first and only then the owner's fallback keys. No key is stored in this browser."
                : providerDraft === "gateway"
                  ? "Gateway requests use the server proxy and deployment AI_GATEWAY_API_KEY when no override is entered. Model availability and pricing depend on the Gateway account; load its catalog with Test connection."
                  : providerDraft === "nearai"
                    ? "NEAR AI calls stay server-side using NEAR_AI_API_KEY. The selected DeepSeek V4.1 Flash 1017 abliteration model is documented at 1,048,576 context tokens; plan and account limits still apply."
                    : providerDraft === "abliteration"
                      ? "Abliteration.ai calls stay server-side using ABLITERATION_API_KEY. Its hosted Flash model is documented at 1,048,576 context tokens and has reduced refusals, not guaranteed unrestricted behavior."
                      : "This browser stores the API key locally and sends it directly to the selected provider. Do not use a key you cannot expose to this browser. For document edits, only detected text is included."}
            </div>
            <div className="mt-2 flex items-center gap-3">
              <button
                disabled={
                  loadingModels ||
                  (!keyDraft.trim() &&
                    !baseUrlDraft.trim() &&
                    !["gateway", "nearai", "abliteration"].includes(providerDraft))
                }
                onClick={checkApiKey}
                className="tactile rounded-full bg-g-surface px-4 py-2 text-sm hover:bg-g-hover disabled:opacity-40"
              >
                {loadingModels ? "Loading…" : "Test connection"}
              </button>
              {keyCheck && <span className="text-xs text-g-sub">{keyCheck}</span>}
            </div>
            {providerDraft !== "builtin" && (
              <>
                <label className="mt-4 block text-sm font-medium">
                  Proxy URL{" "}
                  <span className="font-normal text-g-sub">(optional, e.g. /api/coarena)</span>
                  <input
                    type="text"
                    autoComplete="off"
                    value={baseUrlDraft}
                    onChange={(e) => setBaseUrlDraft(e.target.value)}
                    placeholder={
                      providerDraft === "gateway"
                        ? "/api/gateway or " + GATEWAY_BASE_URL
                        : providerDraft === "nearai"
                          ? "/api/nearai or " + NEAR_AI_BASE_URL
                          : providerDraft === "abliteration"
                            ? "/api/abliteration or " + ABLITERATION_BASE_URL
                            : providerDraft === "arena"
                              ? ARENA_BASE_URL
                              : COARENA_BASE_URL
                    }
                    className="mt-1.5 w-full rounded-xl border border-black/15 px-3 py-2 text-sm outline-none focus:border-g-blue focus:ring-2 focus:ring-g-blue/20"
                  />
                </label>
                <label className="mt-4 block text-sm font-medium">
                  AI Model{" "}
                  <span className="font-normal text-g-sub">(provider access and pricing vary)</span>
                  {models.length > 0 ? (
                    <select
                      value={modelDraft}
                      onChange={(e) => setModelDraft(e.target.value)}
                      className="mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="">
                        {providerDraft === "gateway"
                          ? "openai/gpt-4o-mini"
                          : providerDraft === "nearai"
                            ? "deepseek-ai/DeepSeek-V4.1-Flash-1017-abliterated"
                            : providerDraft === "abliteration"
                              ? "abliterated-model-large-flash"
                              : providerDraft === "arena"
                                ? "arena-auto"
                                : "Auto (first free model)"}
                      </option>
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.id}
                          {m.free ? " (free)" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      autoComplete="off"
                      value={modelDraft}
                      onChange={(e) => setModelDraft(e.target.value)}
                      placeholder={
                        providerDraft === "gateway"
                          ? "openai/gpt-4o-mini"
                          : providerDraft === "nearai"
                            ? "deepseek-ai/DeepSeek-V4.1-Flash-1017-abliterated"
                            : providerDraft === "abliteration"
                              ? "abliterated-model-large-flash"
                              : providerDraft === "arena"
                                ? "arena-auto"
                                : "Auto (first free model)"
                      }
                      className="mt-1.5 w-full rounded-xl border border-black/15 px-3 py-2 text-sm outline-none focus:border-g-blue focus:ring-2 focus:ring-g-blue/20"
                    />
                  )}
                </label>
                <p className="mt-2 text-xs leading-5 text-g-sub">
                  Load the provider’s model catalog with Test connection. GPT-4 is proprietary, not
                  open source; open-weight access and free tiers depend on your provider. No
                  specific 120B model or “unrestricted” behavior is guaranteed.
                </p>
              </>
            )}
            <label className="mt-5 block text-sm font-medium">
              OCR languages
              <select
                value={ocrLanguage}
                onChange={(e) => setOcrLanguageState(e.target.value as OcrLanguage)}
                className="mt-2 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm"
              >
                <option value="eng">English</option>
                <option value="eng+ben">English + Bangla</option>
                <option value="eng+hin">English + Hindi</option>
                <option value="eng+ara">English + Arabic</option>
              </select>
            </label>
            <p className="mt-2 text-xs leading-5 text-g-sub">
              First use of a language downloads its OCR model. A connection is required for the
              initial download.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => {
                  // Wipe the credential from this device and from live state at once.
                  try {
                    localStorage.removeItem("visahobe.coarena-key");
                    localStorage.removeItem("visahobe.coarena-base-url");
                    localStorage.removeItem("visahobe.coarena-model");
                  } catch {
                    /* storage blocked: state is still cleared below */
                  }
                  setKeyDraft("");
                  setBaseUrlDraft("");
                  setModelDraft("");
                  setModels([]);
                  setApiKey("");
                  setApiBaseUrl("");
                  setModelId("");
                  setKeyCheck("API key cleared from this device.");
                }}
                className="mr-auto rounded-full px-4 py-2 text-sm text-red-700 hover:bg-red-50"
              >
                Clear key
              </button>
              <button
                onClick={() => {
                  // Revert every unsaved draft to the saved values.
                  setKeyDraft(apiKey);
                  setBaseUrlDraft(apiBaseUrl);
                  setModelDraft(modelId);
                  setProviderDraft(provider);
                  setKeyCheck(null);
                  setSettingsOpen(false);
                }}
                className="rounded-full px-4 py-2 text-sm hover:bg-g-hover"
              >
                Cancel
              </button>
              <button
                onClick={saveSettings}
                className="rounded-full bg-g-ink px-5 py-2 text-sm font-medium text-white hover:opacity-90"
              >
                Save
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Landing({
  onSubmit,
  onFiles,
  onPickImage,
  onPickPdf,
  onSkills,
  disabled,
  chatTurns,
  chatStreaming,
}: {
  onSubmit: (t: string) => void;
  onFiles: (f: FileList | File[]) => void;
  onPickImage: () => void;
  onPickPdf: () => void;
  onSkills: () => void;
  disabled: boolean;
  chatTurns: { id: string; role: "user" | "assistant"; content: string }[];
  chatStreaming: boolean;
}) {
  const greetingText = "Ask anything or drop a file to begin";
  const [typed, setTyped] = useState("");
  const [showGreeting, setShowGreeting] = useState(true);

  useEffect(() => {
    let i = 0;
    const typeTimer = window.setInterval(() => {
      i += 1;
      setTyped(greetingText.slice(0, i));
      if (i >= greetingText.length) window.clearInterval(typeTimer);
    }, 38);
    const hideTimer = window.setTimeout(() => setShowGreeting(false), 5000);
    return () => {
      window.clearInterval(typeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  const cards = [
    {
      icon: <ImagePlus size={20} />,
      title: "Edit text in an image",
      sub: "PNG, JPG or WebP screenshots, photos, flyers",
      on: onPickImage,
      color: "#9b72cb",
    },
    {
      icon: <FileText size={20} />,
      title: "Edit text in a PDF",
      sub: "Vector or scanned, every page supported",
      on: onPickPdf,
      color: "#d96570",
    },
  ];

  const chips = composerChips({
    onOpenLibrary: onSkills,
    onPickImage,
    onPickPdf,
  });

  const hasChat = chatTurns.length > 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Upper section: Desktop-only quick action cards + scrollable middle chat area */}
      <div className="thin-scroll flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 pt-3 pb-4 sm:px-6">
        <div className="flex w-full max-w-[820px] flex-1 flex-col">
          {/* Upper cards section (desktop only) */}
          {!hasChat && (
            <div className="mb-4 grid grid-cols-1 gap-2 sm:mb-6 sm:grid-cols-3 sm:gap-3">
              {cards.map((c, i) => (
                <button
                  key={c.title}
                  onClick={c.on}
                  style={{ animationDelay: `${80 + i * 65}ms` }}
                  className="fade-up liquid-glass tactile group flex flex-row-reverse items-center justify-end gap-3 rounded-2xl p-3 text-left hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(60,64,67,.16)] sm:min-h-[118px] sm:flex-col sm:items-stretch sm:justify-between sm:gap-0 sm:rounded-3xl sm:p-4"
                >
                  <span className="min-w-0 flex-1 text-[15px] leading-snug text-g-ink sm:flex-none">
                    {c.title}
                    <span className="mt-1 block text-[13px] leading-snug text-g-sub">{c.sub}</span>
                  </span>
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white transition group-hover:scale-110 sm:h-9 sm:w-9 sm:self-end"
                    style={{ background: c.color }}
                  >
                    {c.icon}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Middle canvas: auto-fading animated greeting OR live real-time chat stream */}
          {!hasChat ? (
            <div className="my-auto flex flex-col items-center justify-center py-4 text-center sm:py-8">
              <div
                aria-hidden={!showGreeting}
                className={cn(
                  "float-greeting overflow-hidden px-2 text-center",
                  showGreeting
                    ? "max-h-28 opacity-100"
                    : "max-h-0 -translate-y-4 opacity-0 pointer-events-none",
                )}
              >
                <h1 className="inline-flex items-center justify-center text-[26px] font-medium leading-tight tracking-tight sm:text-[38px]">
                  <span className="g-gradient-text">{typed}</span>
                  <span className="caret-blink ml-1 inline-block h-[0.9em] w-[2.5px] rounded-full bg-g-blue align-middle" />
                </h1>
              </div>
            </div>
          ) : (
            <div className="flex-1 space-y-3 pb-2">
              {chatTurns.map((turn) => (
                <article
                  key={turn.id}
                  className={cn(
                    "reply-enter reply-card whitespace-pre-wrap rounded-3xl px-5 py-3.5 text-[15px] leading-6",
                    turn.role === "user"
                      ? "ml-auto max-w-[85%] bg-g-ink text-white shadow-sm"
                      : "liquid-glass mr-auto max-w-[92%] text-g-ink",
                  )}
                >
                  {turn.role === "assistant" && (
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-g-blue">
                      VisaMOTion
                    </div>
                  )}
                  {turn.content ? (
                    turn.role === "assistant" ? (
                      <div
                        className={cn(
                          "reply-text",
                          chatStreaming &&
                            turn.id === chatTurns[chatTurns.length - 1]?.id &&
                            "reply-streaming",
                        )}
                      >
                        <AnimatedReply
                          text={turn.content}
                          animate={turn.id === chatTurns[chatTurns.length - 1]?.id}
                        />
                      </div>
                    ) : (
                      turn.content
                    )
                  ) : (
                    <span className="inline-flex items-center gap-2 text-sm text-g-sub">
                      <Sparkle size={16} spin /> উত্তর তৈরি হচ্ছে…
                    </span>
                  )}
                </article>
              ))}
              {chatStreaming && <div className="h-2" />}
            </div>
          )}
        </div>
      </div>

      {/* Fixed footer prompt dock */}
      <footer className="safe-pb sticky bottom-0 z-20 shrink-0 bg-g-surface px-3 pt-2.5 pb-3 sm:px-6">
        <div className="mx-auto w-full max-w-[820px]">
          <Composer
            placeholder="Message VisaHOBe or upload a file…"
            onSubmit={onSubmit}
            onFiles={onFiles}
            chips={chips}
            disabled={disabled}
          />
        </div>
      </footer>
    </div>
  );
}

function ToolBtn({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm transition sm:h-9 sm:px-3",
        active ? "bg-g-active text-[#041e49]" : "text-g-ink hover:bg-g-hover",
      )}
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
function IconBtn({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid h-10 w-9 shrink-0 place-items-center rounded-full text-g-ink transition hover:bg-g-hover disabled:opacity-30 disabled:hover:bg-transparent sm:h-9"
    >
      {children}
    </button>
  );
}
const Sep = () => <div className="mx-0.5 h-5 w-px shrink-0 bg-black/10" />;
