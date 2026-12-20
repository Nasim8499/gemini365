import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { composePage } from "../lib/compose";
import type { Box, PageData } from "../lib/types";
import { useEditPulse } from "../lib/edit-fx";
import { cn } from "../utils/cn";

interface Props {
  page: PageData;
  selectedId: string | null;
  hoveredId?: string | null;
  onSelect: (id: string | null) => void;
  compare: boolean;
  zoom: number;
  onZoom: (zoom: number) => void;
  tool: "select" | "draw" | "restyle" | "resize" | "erase" | "describe";
  onDraw: (box: Box) => void;
  onErase: (id: string) => void;
  onResize: (id: string, box: Box) => void;
}

export default function Stage({
  page,
  selectedId,
  hoveredId = null,
  onSelect,
  compare,
  zoom,
  onZoom,
  tool,
  onDraw,
  onErase,
  onResize,
}: Props) {
  const pulsing = useEditPulse();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [drag, setDrag] = useState<Box | null>(null);
  const [spacePanning, setSpacePanning] = useState(false);
  const [resizePreview, setResizePreview] = useState<Box | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const resizeStart = useRef<{ id: string; point: { x: number; y: number }; box: Box } | null>(
    null,
  );
  const spaceHeld = useRef(false);
  const panStart = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const zoomAnchor = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);

  useLayoutEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const calc = () => {
      const pad = 40;
      const s = Math.min(
        (el.clientWidth - pad) / page.width,
        (el.clientHeight - pad) / page.height,
      );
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

  useLayoutEffect(() => {
    const anchor = zoomAnchor.current;
    const host = hostRef.current;
    const pageEl = pageRef.current;
    if (!anchor || !host || !pageEl) return;
    const rect = pageEl.getBoundingClientRect();
    host.scrollLeft += rect.left + anchor.rx * rect.width - anchor.x;
    host.scrollTop += rect.top + anchor.ry * rect.height - anchor.y;
    zoomAnchor.current = null;
  }, [scale]);
  const w = page.width * scale;
  const h = page.height * scale;

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.code === "Space" &&
        !target?.closest("input,textarea,[contenteditable=true],button")
      ) {
        spaceHeld.current = true;
        if (hostRef.current?.matches(":hover")) {
          event.preventDefault();
          setSpacePanning(true);
        }
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        spaceHeld.current = false;
        setSpacePanning(false);
      }
    };
    const blur = () => {
      spaceHeld.current = false;
      setSpacePanning(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    const pageElement = pageRef.current;
    const region = page.regions.find((item) => item.id === (hoveredId ?? selectedId));
    if (!host || !pageElement || !region) return;
    const pageRect = pageElement.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();
    const cx = pageRect.left + (region.x + region.w / 2) * scale;
    const cy = pageRect.top + (region.y + region.h / 2) * scale;
    const outside =
      cx < hostRect.left + 28 ||
      cx > hostRect.right - 28 ||
      cy < hostRect.top + 28 ||
      cy > hostRect.bottom - 28;
    if (outside)
      host.scrollTo({
        left: Math.max(0, host.scrollLeft + cx - (hostRect.left + host.clientWidth / 2)),
        top: Math.max(0, host.scrollTop + cy - (hostRect.top + host.clientHeight / 2)),
        behavior: "smooth",
      });
  }, [hoveredId, selectedId, page.regions, scale]);

  const local = (e: React.PointerEvent) => {
    const r = pageRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };

  const rectOf = (a: { x: number; y: number }, b: { x: number; y: number }): Box => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });

  return (
    <div
      ref={hostRef}
      className={cn(
        "thin-scroll relative h-full w-full overflow-auto",
        spacePanning && "cursor-grab",
      )}
      onWheel={(e) => {
        e.preventDefault();
        const pageRect = pageRef.current?.getBoundingClientRect();
        if (pageRect)
          zoomAnchor.current = {
            x: e.clientX,
            y: e.clientY,
            rx: (e.clientX - pageRect.left) / pageRect.width,
            ry: (e.clientY - pageRect.top) / pageRect.height,
          };
        onZoom(Math.max(0.25, Math.min(4, +(zoom * Math.exp(-e.deltaY * 0.0015)).toFixed(3))));
      }}
      onPointerDown={(e) => {
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2) {
          const pts = [...pointers.current.values()];
          pinch.current = {
            distance: Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y),
            zoom,
          };
          panStart.current = null;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        } else if (
          (tool === "select" || spaceHeld.current) &&
          (spaceHeld.current || (e.target as HTMLElement).tagName !== "BUTTON")
        ) {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          panStart.current = {
            x: e.clientX,
            y: e.clientY,
            left: e.currentTarget.scrollLeft,
            top: e.currentTarget.scrollTop,
          };
        }
      }}
      onPointerMove={(e) => {
        if (pointers.current.has(e.pointerId))
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch.current && pointers.current.size >= 2) {
          const pts = [...pointers.current.values()];
          const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
          const pageRect = pageRef.current?.getBoundingClientRect();
          const midX = (pts[0]!.x + pts[1]!.x) / 2;
          const midY = (pts[0]!.y + pts[1]!.y) / 2;
          if (pageRect)
            zoomAnchor.current = {
              x: midX,
              y: midY,
              rx: (midX - pageRect.left) / pageRect.width,
              ry: (midY - pageRect.top) / pageRect.height,
            };
          onZoom(Math.max(0.25, Math.min(4, pinch.current.zoom * (dist / pinch.current.distance))));
        } else if (panStart.current) {
          e.currentTarget.scrollLeft = panStart.current.left - (e.clientX - panStart.current.x);
          e.currentTarget.scrollTop = panStart.current.top - (e.clientY - panStart.current.y);
        }
      }}
      onPointerUp={(e) => {
        pointers.current.delete(e.pointerId);
        pinch.current = null;
        panStart.current = null;
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        pinch.current = null;
        panStart.current = null;
        resizeStart.current = null;
        setResizePreview(null);
      }}
      onKeyDown={(e) => {
        if (e.code === "Space") e.preventDefault();
      }}
      tabIndex={0}
      aria-label="Document canvas. Hold Space and drag to pan; use the wheel or pinch to zoom."
      style={{ touchAction: "none" }}
    >
      <div className="flex min-h-full min-w-full items-center justify-center p-5">
        <div
          ref={pageRef}
          className="relative shrink-0 overflow-hidden rounded-xl bg-white shadow-[0_10px_40px_rgba(60,64,67,.22)] ring-1 ring-black/5 transition-[width,height] duration-200"
          style={{ width: w, height: h }}
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

          {page.status === "detecting" && <div className="scan-line" />}

          <div
            className={cn(
              "absolute inset-0",
              tool === "draw" || tool === "erase"
                ? "cursor-crosshair touch-none"
                : "cursor-default",
            )}
            onPointerDown={(e) => {
              if (spaceHeld.current) return;
              if (tool === "draw" || tool === "erase") {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                const p = local(e);
                start.current = p;
                setDrag({ x: p.x, y: p.y, w: 0, h: 0 });
              } else if (e.target === e.currentTarget) {
                onSelect(null);
              }
            }}
            onPointerMove={(e) => {
              if (resizeStart.current) {
                const current = local(e);
                const { id, point, box } = resizeStart.current;
                setResizePreview({
                  ...box,
                  w: Math.max(8, box.w + current.x - point.x),
                  h: Math.max(8, box.h + current.y - point.y),
                });
              } else if ((tool === "draw" || tool === "erase") && start.current)
                setDrag(rectOf(start.current, local(e)));
            }}
            onPointerUp={(e) => {
              if (resizeStart.current) {
                const current = local(e);
                const { id, point, box } = resizeStart.current;
                onResize(
                  id,
                  resizePreview ?? {
                    ...box,
                    w: Math.max(8, box.w + current.x - point.x),
                    h: Math.max(8, box.h + current.y - point.y),
                  },
                );
                resizeStart.current = null;
                setResizePreview(null);
              } else if ((tool === "draw" || tool === "erase") && start.current) {
                const r = rectOf(start.current, local(e));
                start.current = null;
                setDrag(null);
                if (r.w > 8 && r.h > 8) onDraw(r);
              }
            }}
          >
            {!compare &&
              tool !== "draw" &&
              page.regions.map((r, i) => {
                const sel = r.id === selectedId || r.id === hoveredId;
                return (
                  <button
                    key={r.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (tool === "erase") onErase(r.id);
                      else onSelect(r.id);
                    }}
                    title={r.text}
                    className={cn(
                      "region-box box-in absolute rounded-[3px] border",
                      sel
                        ? "region-active border-2 border-g-blue bg-g-blue/10 shadow-[0_0_0_4px_rgba(66,133,244,.18)]"
                        : r.edited
                          ? "border-[#34a853]/70 bg-[#34a853]/5"
                          : "border-g-blue/40 border-dashed",
                    )}
                    style={{
                      left:
                        (resizePreview && resizeStart.current?.id === r.id
                          ? resizePreview.x
                          : r.x) *
                          scale -
                        2,
                      top:
                        (resizePreview && resizeStart.current?.id === r.id
                          ? resizePreview.y
                          : r.y) *
                          scale -
                        2,
                      width:
                        (resizePreview && resizeStart.current?.id === r.id
                          ? resizePreview.w
                          : r.w) *
                          scale +
                        4,
                      height:
                        (resizePreview && resizeStart.current?.id === r.id
                          ? resizePreview.h
                          : r.h) *
                          scale +
                        4,
                      animationDelay: `${Math.min(i * 18, 600)}ms`,
                    }}
                  >
                    {pulsing.includes(r.id) && <span className="edit-bloom" aria-hidden="true" />}
                    {selectedId === r.id && tool === "resize" && (
                      <span
                        role="button"
                        aria-label="Resize selected region"
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          event.currentTarget.setPointerCapture(event.pointerId);
                          const box = { x: r.x, y: r.y, w: r.w, h: r.h };
                          resizeStart.current = { id: r.id, point: local(event), box };
                          setResizePreview(box);
                        }}
                        className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-blue-600 shadow-md"
                      />
                    )}
                  </button>
                );
              })}
            {drag && (
              <div
                className="pointer-events-none absolute rounded-[3px] border-2 border-dashed border-[#9b72cb] bg-[#9b72cb]/10"
                style={{
                  left: drag.x * scale,
                  top: drag.y * scale,
                  width: drag.w * scale,
                  height: drag.h * scale,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
