import { FONT_STACKS, type Box, type FontKey, type Region } from "./types";

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function median(arr: number[]) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

export interface StyleHint {
  size?: number;
  baseline?: number;
  left?: number;
  font?: FontKey;
  bold?: boolean;
  italic?: boolean;
}

export type Analysis = Pick<
  Region,
  "font" | "bold" | "italic" | "size" | "color" | "bg" | "baseline" | "inkLeft"
>;

export function fontString(font: FontKey, size: number, bold: boolean, italic: boolean) {
  return `${italic ? "italic " : ""}${bold ? "700" : "400"} ${size}px ${FONT_STACKS[font]}`;
}

/**
 * Estimates background, ink colour, baseline, font family/weight and size of the
 * text sitting inside `box` by analysing pixels and matching rendered candidates
 * against the real ink mask.
 */
export function analyzeRegion(
  base: HTMLCanvasElement,
  box: Box,
  text: string,
  hint: StyleHint = {}
): Analysis {
  const W = base.width;
  const H = base.height;
  const ctx = base.getContext("2d", { willReadFrequently: true })!;
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y));
  const w = Math.max(2, Math.min(W - x0, Math.ceil(box.w)));
  const h = Math.max(2, Math.min(H - y0, Math.ceil(box.h)));
  const m = 3;
  const ex = Math.max(0, x0 - m);
  const ey = Math.max(0, y0 - m);
  const ew = Math.min(W, x0 + w + m) - ex;
  const eh = Math.min(H, y0 + h + m) - ey;
  const img = ctx.getImageData(ex, ey, ew, eh).data;

  // ---- background (median of ring around the box, fallback: whole box)
  const rr: number[] = [], rg: number[] = [], rb: number[] = [];
  const ar: number[] = [], ag: number[] = [], ab: number[] = [];
  for (let y = 0; y < eh; y++) {
    for (let x = 0; x < ew; x++) {
      const gx = x + ex, gy = y + ey;
      const i = (y * ew + x) * 4;
      const inside = gx >= x0 && gx < x0 + w && gy >= y0 && gy < y0 + h;
      if (!inside) {
        rr.push(img[i]!); rg.push(img[i + 1]!); rb.push(img[i + 2]!);
      }
      ar.push(img[i]!); ag.push(img[i + 1]!); ab.push(img[i + 2]!);
    }
  }
  const useRing = rr.length > 12;
  const bgR = median(useRing ? rr : ar) ?? 0;
  const bgG = median(useRing ? rg : ag) ?? 0;
  const bgB = median(useRing ? rb : ab) ?? 0;

  // ---- ink mask
  const dist = new Float32Array(w * h);
  let maxD = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((y + y0 - ey) * ew + (x + x0 - ex)) * 4;
      const d = Math.abs(img[i]! - bgR) + Math.abs(img[i + 1]! - bgG) + Math.abs(img[i + 2]! - bgB);
      dist[y * w + x] = d;
      if (d > maxD) maxD = d;
    }
  }
  const lumBg = (0.299 * bgR + 0.587 * bgG + 0.114 * bgB) / 255;
  const bg = rgbToHex(bgR, bgG, bgB);
  const fallbackColor = lumBg > 0.55 ? "#1f1f1f" : "#ffffff";

  if (maxD < 60) {
    const size = hint.size ?? Math.max(8, h * 0.8);
    return {
      font: hint.font ?? "sans", bold: !!hint.bold, italic: !!hint.italic, size,
      color: fallbackColor, bg,
      baseline: hint.baseline ?? y0 + h * 0.8, inkLeft: hint.left ?? x0,
    };
  }
  const thr = Math.max(60, maxD * 0.45);
  const ink = new Uint8Array(w * h);
  let cr = 0, cg = 0, cb = 0, cn = 0;
  const rows = new Int32Array(h);
  let top = h, bottom = -1, left = w, right = -1, inkCount = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = dist[y * w + x]!;
      if (d >= thr) {
        ink[y * w + x] = 1;
        rows[y]!++;
        inkCount++;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
      if (d >= maxD * 0.8) {
        const i = ((y + y0 - ey) * ew + (x + x0 - ex)) * 4;
        cr += img[i]!; cg += img[i + 1]!; cb += img[i + 2]!; cn++;
      }
    }
  }
  const color = cn ? rgbToHex(cr / cn, cg / cn, cb / cn) : fallbackColor;
  if (!inkCount) {
    return {
      font: hint.font ?? "sans", bold: !!hint.bold, italic: !!hint.italic,
      size: hint.size ?? h * 0.8, color, bg,
      baseline: hint.baseline ?? y0 + h * 0.8, inkLeft: hint.left ?? x0,
    };
  }

  let maxRow = 0;
  for (let y = 0; y < h; y++) if (rows[y]! > maxRow) maxRow = rows[y]!;
  let baseRow = bottom;
  for (let y = bottom; y >= top; y--) {
    if (rows[y]! >= maxRow * 0.35) { baseRow = y; break; }
  }
  const baseline = hint.baseline ?? y0 + baseRow + 1;
  const inkLeft = hint.left ?? x0 + left;
  const inkW = Math.max(1, right - left + 1);
  const capH = Math.max(2, baseRow + 1 - top);
  const hasTall = /[A-Z0-9bdfhklt]/.test(text);
  const sizeH = hint.size ?? capH / (hasTall ? 0.72 : 0.53);

  // ---- match candidate fonts against the ink mask
  const clean = text.replace(/\s+/g, " ").trim();
  let best = {
    font: hint.font ?? ("sans" as FontKey), bold: !!hint.bold, italic: !!hint.italic,
    size: Math.max(6, sizeH), score: -1,
  };
  if (clean.length >= 2) {
    const mc = document.createElement("canvas");
    mc.width = w; mc.height = h;
    const mctx = mc.getContext("2d", { willReadFrequently: true })!;
    const fonts: FontKey[] = ["sans", "serif", "mono"];
    for (const f of fonts) {
      for (const b of [false, true]) {
        mctx.font = fontString(f, 100, b, !!hint.italic);
        const w100 = mctx.measureText(clean).width || 1;
        let size = hint.size ?? (inkW / w100) * 100;
        if (!hint.size) size = Math.min(sizeH * 1.45, Math.max(sizeH * 0.7, size));
        mctx.fillStyle = "#fff";
        mctx.fillRect(0, 0, w, h);
        mctx.fillStyle = "#000";
        mctx.font = fontString(f, size, b, !!hint.italic);
        mctx.textBaseline = "alphabetic";
        mctx.fillText(clean, inkLeft - x0, baseline - y0);
        const rd = mctx.getImageData(0, 0, w, h).data;
        let inter = 0, rcount = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (rd[(y * w + x) * 4]! < 128) {
              rcount++;
              // tolerance of 1px around the real ink
              let hit = ink[y * w + x] === 1;
              if (!hit) {
                for (let dy = -1; dy <= 1 && !hit; dy++) {
                  for (let dx = -1; dx <= 1; dx++) {
                    const nx = x + dx, ny = y + dy;
                    if (nx >= 0 && ny >= 0 && nx < w && ny < h && ink[ny * w + nx]) { hit = true; break; }
                  }
                }
              }
              if (hit) inter++;
            }
          }
        }
        const score = inter / (rcount + inkCount - inter + 1);
        const bonus = hint.font === f ? 0.03 : 0;
        if (score + bonus > best.score) best = { font: f, bold: b, italic: !!hint.italic, size, score: score + bonus };
      }
    }
  } else {
    best.size = Math.max(6, sizeH);
  }

  return {
    font: best.font, bold: best.bold, italic: best.italic,
    size: Math.round(best.size * 2) / 2, color, bg, baseline, inkLeft,
  };
}
