export type FontKey = "sans" | "serif" | "mono" | "script";
export type Align = "left" | "center" | "right";

export const FONT_STACKS: Record<FontKey, string> = {
  sans: '"Inter","Helvetica Neue",Helvetica,Arial,sans-serif',
  serif: 'Georgia,"Times New Roman",Times,serif',
  mono: '"SF Mono",Menlo,Consolas,"Liberation Mono",monospace',
  script: '"Segoe Script","Snell Roundhand","Brush Script MT",cursive',
};

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Region extends Box {
  id: string;
  text: string;
  newText: string;
  font: FontKey;
  size: number;
  bold: boolean;
  italic: boolean;
  color: string;
  bg: string;
  baseline: number;
  inkLeft: number;
  align: Align;
  fit: boolean;
  edited: boolean;
  seed: number;
  conf: number;
  source: "pdf" | "ocr" | "manual";
}

export interface PageData {
  id: string;
  index: number;
  base: HTMLCanvasElement;
  width: number;
  height: number;
  /** PDF render scale for this page; mixed-size PDFs need per-page coordinates. */
  renderScale?: number | undefined;
  regions: Region[];
  status: "idle" | "detecting" | "done" | "error";
  past: Region[][];
  future: Region[][];
  lastKey: string;
  lastTime: number;
}

export interface Doc {
  id: string;
  name: string;
  kind: "image" | "pdf";
  pages: PageData[];
  pageIdx: number;
  pdf?: any;
  scale?: number;
  thumb: string;
  truncatedPages?: number;
}

export interface RawLine {
  text: string;
  box: Box;
  conf: number;
  source: "pdf" | "ocr";
  hint?: {
    size?: number;
    baseline?: number;
    left?: number;
    font?: FontKey;
    bold?: boolean;
    italic?: boolean;
  };
}
