import { fontString } from "./analyze";
import { buildPatch } from "./inpaint";
import type { PageData, Region } from "./types";

type Composable = Pick<PageData, "id" | "base" | "width" | "height" | "regions">;

function drawRegionText(ctx: CanvasRenderingContext2D, r: Region) {
  const text = r.newText;
  if (!text) return;
  const lines = text.split("\n");
  let size = r.size;
  ctx.font = fontString(r.font, size, r.bold, r.italic);
  if (r.fit) {
    let maxW = 0;
    for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
    if (maxW > r.w * 1.01 && r.w > 4) size = size * (r.w / maxW);
  }
  ctx.font = fontString(r.font, size, r.bold, r.italic);
  ctx.fillStyle = r.color;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = r.align;
  const ax = r.align === "left" ? r.inkLeft : r.align === "center" ? r.x + r.w / 2 : r.x + r.w;
  lines.forEach((l, i) => ctx.fillText(l, ax, r.baseline + i * size * 1.2));
}

export function composePage(target: HTMLCanvasElement, page: Composable, showOriginal = false, includeEditedText = true) {
  if (target.width !== page.width || target.height !== page.height) {
    target.width = page.width;
    target.height = page.height;
  }
  const ctx = target.getContext("2d")!;
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(page.base, 0, 0);
  if (showOriginal) return;
  const edited = page.regions.filter((r) => r.edited);
  for (const r of edited) {
    const p = buildPatch(page.id, page.base, r);
    ctx.drawImage(p.canvas, p.x, p.y);
  }
  if (!includeEditedText) return;
  for (const r of edited) {
    ctx.save();
    drawRegionText(ctx, r);
    ctx.restore();
  }
}

export function renderToCanvas(page: Composable, includeEditedText = true) {
  const c = document.createElement("canvas");
  composePage(c, page, false, includeEditedText);
  return c;
}
