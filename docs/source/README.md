# VisaHOBe File Editor

Browser-based editor for text regions in images and PDFs, with local OCR, inpainting and optional Coarena-assisted edits.

Live: https://visahobe-file-editor.vercel.app

## What it does
- Opens images (JPG, PNG, WEBP) and multi-page PDFs. PDF import currently renders at most 40 pages to limit memory use.
- Reads embedded PDF text or runs OCR. Profile & settings offers English, English + Bangla, Hindi, and Arabic; a language model is downloaded on first use.
- Click a detected region or draw a box to edit. Re-detection tries to preserve existing edits and history.
- Supports deterministic replacement commands such as `replace Austin with Denver`.
- Optional natural-language edits and translation through Coarena's OpenAI-compatible API; responses can only target detected regions and should be reviewed before export.
- Inpainting, per-page undo/redo, zoom, and before/after comparison.
- Export selected pages as PNG or PDF. PDF offers flattened output or selectable vector replacement text. Artwork and original PDF content are rasterized, so this is not a fully editable-PDF round trip.
- Installable PWA shell and camera capture on supported phones. The app shell can be cached, but offline OCR needs the relevant trained data to have already been downloaded.

## Privacy and limitations
- OCR, editing and export run in the browser. When you explicitly request a Coarena AI edit, the instruction and detected text are sent to Coarena.
- The API key is stored in this browser's local storage and sent directly to Coarena. There is no server-side proxy; do not use a key you cannot expose to this browser environment.
- This repository does not include email-link authentication, cloud document storage, remote version history, or share-link infrastructure.
- The model is instructed not to invent document facts or approvals. Review every generated change against the source; this is not a visa or legal advisor.

## Stack
Vite 7, React 19, TypeScript, Tailwind 4, pdf.js, jsPDF, Tesseract.js, Vitest.

## Local development
```bash
npm install
npm run dev
npm test
npm run build
```

## Deploy
The Vite single-file build emits `dist/index.html` plus the PWA manifest, icon, and service worker. Deploy the complete `dist/` directory on a static host; hosting only the HTML file will omit PWA assets. Production runs on Vercel.
