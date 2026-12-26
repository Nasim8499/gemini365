import { FileText, ImagePlus, ListChecks, PenLine, ScanFace, Sparkles } from "lucide-react";
import type { ComposerChip } from "./Composer";

/**
 * Quick-access chips shown under the main composer.
 * The first three drop a ready skill prompt into the box (and focus it) so the
 * country or route can be typed straight in; the file chips open the picker, and
 * the last chip opens the full skill library.
 */
export function composerChips({
  onOpenLibrary,
  onPickImage,
  onPickPdf,
}: {
  onOpenLibrary: () => void;
  onPickImage: () => void;
  onPickPdf: () => void;
}): ComposerChip[] {
  return [
    {
      label: "Passport photo crop",
      value: "Passport photo crop for a visa application",
      icon: <ScanFace size={15} />,
    },
    {
      label: "Document checklist",
      value: "Document checklist for a visitor visa application",
      icon: <ListChecks size={15} />,
    },
    {
      label: "Cover letter",
      value: "Cover letter for a student visa application",
      icon: <PenLine size={15} />,
    },
    {
      label: "Edit an image",
      icon: <ImagePlus size={15} />,
      onClick: onPickImage,
    },
    {
      label: "Edit a PDF",
      icon: <FileText size={15} />,
      onClick: onPickPdf,
    },
    {
      label: "All skills",
      icon: <Sparkles size={15} />,
      onClick: onOpenLibrary,
    },
  ];
}
