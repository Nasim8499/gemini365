import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { composePage } from "../lib/compose";
import type { Box, PageData } from "../lib/types";
import { cn } from "../utils/cn";

interface Props {
  page: PageData;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  compare: boolean;
  zoom: number;
  tool: "select" | "draw";
  onDraw: (box: Box) => void;
}

export default function Stage({ page, selectedId, onSelect, compare, zoom, tool, onDraw }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [drag, setDrag] = useState<Box | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const calc = () => {
      const pad = 40;
      const s = Math.min((el.clientWidth - pad) / page.width, (el.clientHeight - pad) / page.height);
      setFit(Math.max(0.05, s));
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [page.width, page.height]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const id = requestAnimationFrame(() => composePage(c, page, compare));
    return () => cancelAnimationFrame(id);
  }, [page, page.regions, compare]);

  const scale = fit * zoom;
  const w = page.width * scale;
  const h = page.height * scale;

  const local = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };

  const rectOf = (a: { x: number; y: number }, b: { x: number; y: number }): Box => ({
    x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y),
  });

  return (
    <div ref={hostRef} className="thin-scroll relative h-full w-full overflow-auto">
      <div className="flex min-h-full min-w-full items-center justify-center p-5">
        <div
          className="relative shrink-0 overflow-hidden rounded-xl bg-white shadow-[0_10px_40px_rgba(60,64,67,.22)] ring-1 ring-black/5 transition-[width,height] duration-200"
          style={{ width: w, height: h }}
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

          {page.status === "detecting" && <div className="scan-line" />}

          <div
            className={cn("absolute inset-0", tool === "draw" ? "cursor-crosshair touch-none" : "cursor-default")}
            onPointerDown={(e) => {
              if (tool === "draw") {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                const p = local(e);
                start.current = p;
                setDrag({ x: p.x, y: p.y, w: 0, h: 0 });
              } else if (e.target === e.currentTarget) {
                onSelect(null);
              }
            }}
            onPointerMove={(e) => {
              if (tool === "draw" && start.current) setDrag(rectOf(start.current, local(e)));
            }}
            onPointerUp={(e) => {
              if (tool === "draw" && start.current) {
                const r = rectOf(start.current, local(e));
                start.current = null;
                setDrag(null);
                if (r.w > 8 && r.h > 8) onDraw(r);
              }
            }}
          >
            {!compare &&
              tool === "select" &&
              page.regions.map((r, i) => {
                const sel = r.id === selectedId;
                return (
                  <button
                    key={r.id}
                    onClick={(e) => { e.stopPropagation(); onSelect(r.id); }}
                    title={r.text}
                    className={cn(
                      "region-box box-in absolute rounded-[3px] border",
                      sel
                        ? "border-2 border-g-blue bg-g-blue/10 shadow-[0_0_0_4px_rgba(66,133,244,.18)]"
                        : r.edited
                          ? "border-[#34a853]/70 bg-[#34a853]/5"
                          : "border-g-blue/40 border-dashed"
                    )}
                    style={{
                      left: r.x * scale - 2, top: r.y * scale - 2, width: r.w * scale + 4, height: r.h * scale + 4,
                      animationDelay: `${Math.min(i * 18, 600)}ms`,
                    }}
                  />
                );
              })}
            {drag && (
              <div
                className="pointer-events-none absolute rounded-[3px] border-2 border-dashed border-[#9b72cb] bg-[#9b72cb]/10"
                style={{ left: drag.x * scale, top: drag.y * scale, width: drag.w * scale, height: drag.h * scale }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
