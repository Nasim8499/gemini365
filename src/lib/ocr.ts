import type { Worker } from "tesseract.js";
import type { Box, RawLine } from "./types";

export type OcrLanguage = "eng" | "eng+ben" | "eng+hin" | "eng+ara";

let workerPromise: Promise<Worker> | null = null;
let loadedLanguage = "eng";
let selectedLanguage: OcrLanguage = "eng";
let progressCb: ((p: number, status: string) => void) | null = null;

export function setOcrLanguage(language: OcrLanguage) {
  selectedLanguage = language;
}

export function getOcrLanguage() {
  return selectedLanguage;
}

export function containsRecognizableText(text: string) {
  return /[\p{L}\p{N}]/u.test(text);
}

export function onOcrProgress(cb: ((p: number, status: string) => void) | null) {
  progressCb = cb;
}

async function getWorker() {
  if (!workerPromise) {
    // The OCR engine loads only when text actually has to be read.
    workerPromise = import("tesseract.js").then(({ createWorker }) => createWorker(selectedLanguage, 1, {
      logger: (m: any) => progressCb?.(m.progress ?? 0, m.status ?? ""),
    })).then((worker) => {
      loadedLanguage = selectedLanguage;
      return worker;
    }).catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  const worker = await workerPromise;
  if (loadedLanguage !== selectedLanguage) {
    await worker.reinitialize(selectedLanguage);
    loadedLanguage = selectedLanguage;
  }
  return worker;
}

/** Run OCR and return text lines (split on very wide gaps so columns stay separate). */
export async function ocrCanvas(canvas: HTMLCanvasElement, rect?: Box): Promise<RawLine[]> {
  const worker = await getWorker();
  // up-scale small inputs for better accuracy
  const src = rect ? crop(canvas, rect) : canvas;
  const longest = Math.max(src.width, src.height);
  const scale = longest < 1500 ? Math.min(3, 1800 / longest) : 1;
  let input = src;
  if (scale > 1.05) {
    input = document.createElement("canvas");
    input.width = Math.round(src.width * scale);
    input.height = Math.round(src.height * scale);
    const c = input.getContext("2d")!;
    c.imageSmoothingQuality = "high";
    c.drawImage(src, 0, 0, input.width, input.height);
  } else {
    // pad tiny crops
  }
  const s = input === src ? 1 : input.width / src.width;
  const ox = rect ? (src as any).__ox ?? rect.x : 0;
  const oy = rect ? (src as any).__oy ?? rect.y : 0;
  const res: any = await worker.recognize(input, {}, { blocks: true });
  const out: RawLine[] = [];
  const blocks = res.data.blocks ?? [];
  for (const b of blocks) {
    for (const p of b.paragraphs ?? []) {
      for (const l of p.lines ?? []) {
        const words = (l.words ?? []).filter((w: any) => w.text?.trim() && w.confidence > 35);
        if (!words.length) continue;
        const lh = l.bbox.y1 - l.bbox.y0;
        // split into segments at large gaps
        let seg: any[] = [];
        const flush = () => {
          if (!seg.length) return;
          const x0 = Math.min(...seg.map((w) => w.bbox.x0));
          const x1 = Math.max(...seg.map((w) => w.bbox.x1));
          const y0 = Math.min(...seg.map((w) => w.bbox.y0));
          const y1 = Math.max(...seg.map((w) => w.bbox.y1));
          const text = seg.map((w) => w.text.trim()).join(" ");
          const conf = seg.reduce((a, w) => a + w.confidence, 0) / seg.length;
          if (containsRecognizableText(text)) {
            out.push({
              text,
              conf,
              source: "ocr",
              box: { x: ox + x0 / s, y: oy + y0 / s, w: (x1 - x0) / s, h: (y1 - y0) / s },
            });
          }
          seg = [];
        };
        for (const w of words) {
          const prev = seg[seg.length - 1];
          if (prev && w.bbox.x0 - prev.bbox.x1 > lh * 2.2) flush();
          seg.push(w);
        }
        flush();
      }
    }
  }
  return out.filter((l) => l.box.w > 4 && l.box.h > 4);
}

function crop(canvas: HTMLCanvasElement, r: Box) {
  const c = document.createElement("canvas");
  const pad = 4;
  const x = Math.max(0, Math.floor(r.x) - pad), y = Math.max(0, Math.floor(r.y) - pad);
  const w = Math.min(canvas.width - x, Math.ceil(r.w) + pad * 2);
  const h = Math.min(canvas.height - y, Math.ceil(r.h) + pad * 2);
  c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(canvas, x, y, w, h, 0, 0, w, h);
  // keep coordinates consistent with original rect offset
  (c as any).__ox = x; (c as any).__oy = y;
  return c;
}
