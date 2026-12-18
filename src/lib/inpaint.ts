import { hexToRgb } from "./analyze";
import type { Region } from "./types";

function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rand: () => number) {
  const u = Math.max(1e-6, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function smooth(a: Float32Array, n: number, c: number) {
  // 5 tap moving average per channel (stride c)
  const out = new Float32Array(a.length);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < c; k++) {
      let s = 0, cnt = 0;
      for (let d = -2; d <= 2; d++) {
        const j = i + d;
        if (j >= 0 && j < n) { s += a[j * c + k]!; cnt++; }
      }
      out[i * c + k] = s / cnt;
    }
  }
  return out;
}

export interface Patch {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
}

const cache = new Map<string, Patch>();

/**
 * Removes the original glyphs: builds a boundary-interpolated background model
 * (handles gradients), isolates ink pixels, harmonically diffuses the residual
 * into the hole and re-injects matched sensor grain so the fill is seamless.
 */
export function buildPatch(pageId: string, base: HTMLCanvasElement, r: Region): Patch {
  const key = `${pageId}|${r.x}|${r.y}|${r.w}|${r.h}|${r.seed}|${r.bg}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const W = base.width, H = base.height;
  const ctx = base.getContext("2d", { willReadFrequently: true })!;
  const m = 5;
  const bx = Math.floor(r.x), by = Math.floor(r.y);
  const bw = Math.ceil(r.w), bh = Math.ceil(r.h);
  const px0 = Math.max(0, bx - m), py0 = Math.max(0, by - m);
  const px1 = Math.min(W, bx + bw + m), py1 = Math.min(H, by + bh + m);
  const pw = Math.max(1, px1 - px0), ph = Math.max(1, py1 - py0);
  const img = ctx.getImageData(px0, py0, pw, ph);
  const d = img.data;
  const flat = hexToRgb(r.bg);

  const lx0 = bx - px0, lx1 = lx0 + bw;
  const ly0 = by - py0, ly1 = ly0 + bh;

  const pix = (x: number, y: number, k: number) => d[(y * pw + x) * 4 + k]!;

  const sampleSide = (axis: "col" | "row", at: number[], len: number) => {
    // returns len*3 floats averaged over the `at` lines, or flat colour if not available
    const out = new Float32Array(len * 3);
    for (let i = 0; i < len; i++) {
      for (let k = 0; k < 3; k++) {
        let s = 0, c = 0;
        for (const a of at) {
          const x = axis === "col" ? a : i;
          const y = axis === "col" ? i : a;
          if (x >= 0 && y >= 0 && x < pw && y < ph) { s += pix(x, y, k); c++; }
        }
        out[i * 3 + k] = c ? s / c : flat[k]!;
      }
    }
    return out;
  };
  const leftOk = lx0 >= 3, rightOk = pw - lx1 >= 3, topOk = ly0 >= 3, botOk = ph - ly1 >= 3;
  const flatArr = (n: number) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = flat[0]; a[i * 3 + 1] = flat[1]; a[i * 3 + 2] = flat[2]; }
    return a;
  };
  let L = leftOk ? sampleSide("col", [lx0 - 3, lx0 - 2], ph) : flatArr(ph);
  let R = rightOk ? sampleSide("col", [lx1 + 1, lx1 + 2], ph) : flatArr(ph);
  let T = topOk ? sampleSide("row", [ly0 - 3, ly0 - 2], pw) : flatArr(pw);
  let B = botOk ? sampleSide("row", [ly1 + 1, ly1 + 2], pw) : flatArr(pw);
  if (!leftOk && rightOk) L = R;
  if (!rightOk && leftOk) R = L;
  if (!topOk && botOk) T = B;
  if (!botOk && topOk) B = T;
  L = smooth(L, ph, 3); R = smooth(R, ph, 3); T = smooth(T, pw, 3); B = smooth(B, pw, 3);

  // background model
  const est = new Float32Array(pw * ph * 3);
  for (let y = 0; y < ph; y++) {
    const ty = Math.min(1, Math.max(0, (y - ly0 + 0.5) / bh));
    for (let x = 0; x < pw; x++) {
      const tx = Math.min(1, Math.max(0, (x - lx0 + 0.5) / bw));
      for (let k = 0; k < 3; k++) {
        const hz = L[y * 3 + k]! * (1 - tx) + R[y * 3 + k]! * tx;
        const vt = T[x * 3 + k]! * (1 - ty) + B[x * 3 + k]! * ty;
        est[(y * pw + x) * 3 + k] = (hz + vt) / 2;
      }
    }
  }

  // ink mask inside box (+2px for anti-aliasing spill)
  const zx0 = Math.max(0, lx0 - 2), zx1 = Math.min(pw, lx1 + 2);
  const zy0 = Math.max(0, ly0 - 2), zy1 = Math.min(ph, ly1 + 2);
  const dist = new Float32Array(pw * ph);
  let maxD = 0;
  for (let y = zy0; y < zy1; y++) {
    for (let x = zx0; x < zx1; x++) {
      const p = y * pw + x;
      const dd =
        Math.abs(d[p * 4]! - est[p * 3]!) + Math.abs(d[p * 4 + 1]! - est[p * 3 + 1]!) + Math.abs(d[p * 4 + 2]! - est[p * 3 + 2]!);
      dist[p] = dd;
      if (dd > maxD) maxD = dd;
    }
  }
  const thr = Math.max(45, maxD * 0.2);
  let mask = new Uint8Array(pw * ph);
  for (let y = zy0; y < zy1; y++) for (let x = zx0; x < zx1; x++) if (dist[y * pw + x]! > thr) mask[y * pw + x] = 1;

  const rad = Math.max(1, Math.min(3, Math.round(bh / 18)));
  for (let it = 0; it < rad; it++) {
    const nm = new Uint8Array(mask);
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        if (mask[y * pw + x]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < pw && ny < ph && mask[ny * pw + nx]) { nm[y * pw + x] = 1; }
          }
        }
      }
    }
    mask = nm;
  }

  // residual of known pixels
  const res = new Float32Array(pw * ph * 3);
  let sum = 0, sum2 = 0, cnt = 0;
  for (let p = 0; p < pw * ph; p++) {
    if (mask[p]) continue;
    for (let k = 0; k < 3; k++) res[p * 3 + k] = d[p * 4 + k]! - est[p * 3 + k]!;
    const l = (res[p * 3]! + res[p * 3 + 1]! + res[p * 3 + 2]!) / 3;
    sum += l; sum2 += l * l; cnt++;
  }
  const mean = cnt ? sum / cnt : 0;
  const sigma = cnt ? Math.min(9, Math.sqrt(Math.max(0, sum2 / cnt - mean * mean))) : 0;

  // harmonic diffusion of the residual into the hole (Gauss-Seidel)
  for (let it = 0; it < 40; it++) {
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const p = y * pw + x;
        if (!mask[p]) continue;
        for (let k = 0; k < 3; k++) {
          let s = 0, c = 0;
          if (x > 0) { s += res[(p - 1) * 3 + k]!; c++; }
          if (x < pw - 1) { s += res[(p + 1) * 3 + k]!; c++; }
          if (y > 0) { s += res[(p - pw) * 3 + k]!; c++; }
          if (y < ph - 1) { s += res[(p + pw) * 3 + k]!; c++; }
          res[p * 3 + k] = c ? s / c : 0;
        }
      }
    }
  }

  const rand = mulberry32((r.seed + 1) * 2654435761);
  const out = new ImageData(pw, ph);
  for (let p = 0; p < pw * ph; p++) {
    if (!mask[p]) continue;
    const n = sigma > 0.6 ? gauss(rand) * sigma : 0;
    for (let k = 0; k < 3; k++) {
      const chroma = sigma > 0.6 ? gauss(rand) * sigma * 0.25 : 0;
      out.data[p * 4 + k] = Math.max(0, Math.min(255, est[p * 3 + k]! + res[p * 3 + k]! + mean + n + chroma));
    }
    out.data[p * 4 + 3] = 255;
  }
  const canvas = document.createElement("canvas");
  canvas.width = pw; canvas.height = ph;
  canvas.getContext("2d")!.putImageData(out, 0, 0);

  const patch = { canvas, x: px0, y: py0 };
  if (cache.size > 400) cache.delete(cache.keys().next().value as string);
  cache.set(key, patch);
  return patch;
}
