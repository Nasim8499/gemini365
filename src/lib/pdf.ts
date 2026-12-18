import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { FontKey, RawLine } from "./types";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export async function openPdf(file: File) {
  const data = new Uint8Array(await file.arrayBuffer());
  return pdfjs.getDocument({ data }).promise;
}

export async function renderPdfPage(pdf: any, pageNo: number, targetWidth = 1400) {
  const page = await pdf.getPage(pageNo);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(3, Math.max(1, targetWidth / base.width));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
  return { canvas, scale };
}

/** Embedded text of a vector PDF → exact line boxes + font hints. */
export async function pdfTextLines(pdf: any, pageNo: number, scale: number): Promise<RawLine[]> {
  const page = await pdf.getPage(pageNo);
  const viewport = page.getViewport({ scale });
  const content = await page.getTextContent();
  const styles = content.styles as Record<string, { fontFamily?: string }>;
  type Item = { str: string; x: number; base: number; w: number; fs: number; font: FontKey; bold: boolean; italic: boolean };
  const items: Item[] = [];
  for (const it of content.items as any[]) {
    if (!it.str || !it.str.trim()) {
      if (it.str === " " || it.str === "") continue;
    }
    const t = pdfjs.Util.transform(viewport.transform, it.transform);
    if (Math.abs(t[1]) > 0.02 || Math.abs(t[2]) > 0.02 * Math.abs(t[3]) + 0.5) {
      if (Math.abs(t[1]) > 0.02) continue; // rotated
    }
    const fs = Math.hypot(t[2], t[3]);
    if (fs < 4) continue;
    const fam = (styles[it.fontName]?.fontFamily ?? "").toLowerCase();
    const real = String(it.fontName ?? "").toLowerCase();
    const font: FontKey = fam.includes("mono") ? "mono" : fam.includes("serif") && !fam.includes("sans") ? "serif" : "sans";
    items.push({
      str: it.str, x: t[4], base: t[5], w: it.width * scale, fs, font,
      bold: /bold|black|heavy/.test(real), italic: /italic|oblique/.test(real),
    });
  }
  items.sort((a, b) => (Math.abs(a.base - b.base) < 2 ? a.x - b.x : a.base - b.base));
  const lines: RawLine[] = [];
  let cur: Item[] = [];
  const flush = () => {
    if (!cur.length) return;
    let text = "";
    for (let i = 0; i < cur.length; i++) {
      const c = cur[i]!;
      if (i > 0) {
        const p = cur[i - 1]!;
        const gap = c.x - (p.x + p.w);
        if (gap > c.fs * 0.12 && !text.endsWith(" ") && !c.str.startsWith(" ")) text += " ";
      }
      text += c.str;
    }
    const first = cur[0]!;
    const last = cur[cur.length - 1]!;
    const fs = Math.max(...cur.map((c) => c.fs));
    const trimmed = text.replace(/\s+$/, "");
    if (trimmed.trim()) {
      const x = first.x;
      const w = last.x + last.w - first.x;
      lines.push({
        text: trimmed.trim(),
        conf: 100,
        source: "pdf",
        box: { x, y: first.base - fs * 0.84, w, h: fs * 1.06 },
        hint: { size: fs, baseline: first.base, left: x, font: first.font, bold: first.bold, italic: first.italic },
      });
    }
    cur = [];
  };
  for (const it of items) {
    const p = cur[cur.length - 1];
    if (p) {
      const sameLine = Math.abs(p.base - it.base) < Math.max(p.fs, it.fs) * 0.25;
      const gap = it.x - (p.x + p.w);
      if (!sameLine || gap > Math.max(p.fs, it.fs) * 1.4 || gap < -p.fs * 0.5) flush();
    }
    cur.push(it);
  }
  flush();
  return lines;
}
