import { analyzeRegion } from "./analyze";
import { ocrCanvas } from "./ocr";
import { renderToCanvas } from "./compose";
import type { Box, Doc, PageData, RawLine, Region } from "./types";
// The PDF reader and PDF writer are large, so they load only when a PDF is opened or exported.
const loadPdfTools = () => import("./pdf");

let counter = 0;
export const uid = (p = "id") => `${p}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

function thumbOf(c: HTMLCanvasElement) {
  const t = document.createElement("canvas");
  const s = 120 / Math.max(c.width, c.height);
  t.width = Math.max(1, Math.round(c.width * s));
  t.height = Math.max(1, Math.round(c.height * s));
  t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL("image/jpeg", 0.7);
}

function makePage(canvas: HTMLCanvasElement, index: number, renderScale?: number): PageData {
  return {
    id: uid("page"), index, base: canvas, width: canvas.width, height: canvas.height, renderScale,
    regions: [], status: "idle", past: [], future: [], lastKey: "", lastTime: 0,
  };
}

export function docFromCanvas(canvas: HTMLCanvasElement, name: string): Doc {
  return { id: uid("doc"), name, kind: "image", pages: [makePage(canvas, 0)], pageIdx: 0, thumb: thumbOf(canvas) };
}

export async function docFromFile(file: File, onStatus?: (s: string) => void): Promise<Doc> {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const { openPdf, renderPdfPage } = await loadPdfTools();
    const pdf = await openPdf(file);
    const pages: PageData[] = [];
    let scale = 1;
    const n = Math.min(pdf.numPages, 40);
    for (let i = 1; i <= n; i++) {
      onStatus?.(`Rendering page ${i} of ${n}…`);
      const r = await renderPdfPage(pdf, i);
      scale = r.scale;
      pages.push(makePage(r.canvas, i - 1, r.scale));
    }
    return { id: uid("doc"), name: file.name, kind: "pdf", pages, pageIdx: 0, pdf, scale, thumb: thumbOf(pages[0]!.base), truncatedPages: Math.max(0, pdf.numPages - n) };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Could not read that image"));
      i.src = url;
    });
    const maxDim = 4000;
    const k = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return docFromCanvas(c, file.name);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function regionFromRaw(base: HTMLCanvasElement, raw: RawLine | { text: string; box: Box; conf: number; source: "manual" }): Region {
  const hint = "hint" in raw ? raw.hint : undefined;
  const a = analyzeRegion(base, raw.box, raw.text, hint);
  return {
    id: uid("r"),
    x: Math.max(0, raw.box.x), y: Math.max(0, raw.box.y), w: raw.box.w, h: raw.box.h,
    text: raw.text, newText: raw.text,
    ...a,
    align: "left", fit: true, edited: false, seed: 1, conf: raw.conf, source: raw.source,
  };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

/** One-click detection: embedded PDF text when present, otherwise OCR. */
export async function detectRegions(doc: Doc, page: PageData): Promise<Region[]> {
  let lines: RawLine[] = [];
  if (doc.kind === "pdf" && doc.pdf) {
    try {
      const { pdfTextLines } = await loadPdfTools();
      lines = await pdfTextLines(doc.pdf, page.index + 1, page.renderScale ?? doc.scale ?? 1);
    } catch {
      lines = [];
    }
  }
  if (lines.length < 2) lines = await ocrCanvas(page.base);
  const regions: Region[] = [];
  for (let i = 0; i < lines.length; i++) {
    regions.push(regionFromRaw(page.base, lines[i]!));
    if (i % 8 === 7) await tick();
  }
  return regions;
}

export async function regionFromBox(page: PageData, box: Box): Promise<Region> {
  let text = "";
  let conf = 0;
  let b = box;
  try {
    const found = await ocrCanvas(page.base, box);
    if (found.length) {
      text = found.map((f) => f.text).join(" ");
      conf = found[0]!.conf;
      // only tighten the box when OCR found a single line inside the drawn area
      if (found.length === 1) b = found[0]!.box;
    }
  } catch {
    /* OCR unavailable – leave empty */
  }
  return regionFromRaw(page.base, { text, box: b, conf, source: "manual" });
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export interface ExportOptions {
  pageIndices?: number[];
  mode?: "flattened" | "text-overlay";
}

export async function exportDoc(doc: Doc, format: "png" | "pdf", options: ExportOptions = {}) {
  const stem = doc.name.replace(/\.[^.]+$/, "");
  if (format === "png") {
    const index = options.pageIndices?.[0] ?? doc.pageIdx;
    const c = renderToCanvas(doc.pages[index]!);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    if (blob) download(blob, `${stem}-edited${doc.pages.length > 1 ? `-p${index + 1}` : ""}.png`);
    return;
  }

  const pageIndices = (options.pageIndices?.length ? options.pageIndices : doc.pages.map((_, i) => i))
    .filter((i) => Number.isInteger(i) && i >= 0 && i < doc.pages.length);
  if (!pageIndices.length) throw new Error("Select at least one page to export.");
  const mode = options.mode ?? "flattened";
  const first = doc.pages[pageIndices[0]!]!;
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    unit: "px",
    format: [first.width, first.height],
    orientation: first.width >= first.height ? "l" : "p",
    hotfixes: ["px_scaling"],
    compress: true,
  });
  pageIndices.forEach((index, outputIndex) => {
    const p = doc.pages[index]!;
    if (outputIndex > 0) pdf.addPage([p.width, p.height], p.width >= p.height ? "l" : "p");
    // PNG avoids introducing a second lossy JPEG pass. In text-overlay mode the
    // original glyph patches are raster, but replacement text is real PDF text.
    const c = renderToCanvas(p, mode !== "text-overlay");
    pdf.addImage(c.toDataURL("image/png"), "PNG", 0, 0, p.width, p.height);
    if (mode === "text-overlay") {
      for (const r of p.regions.filter((region) => region.edited && region.newText)) {
        const family = r.font === "serif" ? "times" : r.font === "mono" ? "courier" : "helvetica";
        const style = r.bold && r.italic ? "bolditalic" : r.bold ? "bold" : r.italic ? "italic" : "normal";
        const x = r.align === "left" ? r.inkLeft : r.align === "center" ? r.x + r.w / 2 : r.x + r.w;
        const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((i) => parseInt(r.color.slice(i, i + 2), 16));
        pdf.setFont(family, style);
        pdf.setFontSize(r.size);
        pdf.setTextColor(red, green, blue);
        pdf.text(r.newText.split("\n"), x, r.baseline, {
          align: r.align,
          baseline: "alphabetic",
          maxWidth: r.fit ? r.w : undefined,
          lineHeightFactor: 1.2,
        } as any);
      }
    }
  });
  download(pdf.output("blob"), `${stem}-edited.pdf`);
}
