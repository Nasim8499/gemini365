import { useEffect, useRef, useState } from "react";
import { ArrowUp, FileText, ImagePlus, Plus, X } from "lucide-react";
import { cn } from "../utils/cn";

export type ComposerChip = {
  label: string;
  /** Prompt dropped into the box when the chip is picked. */
  value?: string;
  icon?: React.ReactNode;
  /** Runs instead of filling the box (used for the library shortcut). */
  onClick?: () => void;
};

interface Props {
  placeholder: string;
  onSubmit: (text: string) => void;
  onFiles: (files: FileList | File[]) => void;
  disabled?: boolean;
  chips?: ComposerChip[] | undefined;
  className?: string;
}

export default function Composer({
  placeholder,
  onSubmit,
  onFiles,
  disabled,
  chips,
  className,
}: Props) {
  const [value, setValue] = useState("");
  const [menu, setMenu] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const imgIn = useRef<HTMLInputElement>(null);
  const pdfIn = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(160, el.scrollHeight) + "px";
  }, [value]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [menu]);

  const send = () => {
    const t = value.trim();
    if (!t || disabled) return;
    onSubmit(t);
    setValue("");
  };

  return (
    <div ref={wrap} className={cn("w-full", className)}>
      <div className="g-ring rounded-[28px]">
        <div className="relative rounded-[28px] bg-g-surface shadow-[0_2px_14px_rgba(60,64,67,.12)] ring-1 ring-black/5 transition-shadow focus-within:shadow-[0_6px_28px_rgba(66,133,244,.22)]">
          <textarea
            ref={ta}
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={placeholder}
            enterKeyHint="send"
            className="block w-full resize-none bg-transparent px-5 pt-4 pb-1 sm:px-6 sm:pt-5 sm:pb-2 text-[16px] leading-6 text-g-ink outline-none placeholder:text-g-sub/80"
          />
          <div className="flex items-center gap-1 px-2.5 pb-2.5 sm:px-3 sm:pb-3">
            <div className="relative">
              <button
                onClick={() => setMenu((m) => !m)}
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-full text-g-sub transition hover:bg-g-hover",
                  menu && "rotate-45 bg-g-hover",
                )}
                aria-label="Add files"
              >
                <Plus size={22} />
              </button>
              {menu && (
                <div className="pop-in absolute bottom-12 left-0 z-30 w-64 origin-bottom-left rounded-2xl bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,.18)] ring-1 ring-black/5">
                  <MenuItem
                    icon={<ImagePlus size={19} />}
                    label="Upload image"
                    onClick={() => {
                      imgIn.current?.click();
                      setMenu(false);
                    }}
                  />
                  <MenuItem
                    icon={<FileText size={19} />}
                    label="Upload PDF"
                    onClick={() => {
                      pdfIn.current?.click();
                      setMenu(false);
                    }}
                  />
                </div>
              )}
            </div>
            <button
              onClick={() => imgIn.current?.click()}
              className="hidden h-10 items-center gap-2 rounded-full px-3.5 text-sm text-g-ink transition hover:bg-g-hover sm:flex"
            >
              <ImagePlus size={18} /> Image
            </button>
            <button
              onClick={() => pdfIn.current?.click()}
              className="hidden h-10 items-center gap-2 rounded-full px-3.5 text-sm text-g-ink transition hover:bg-g-hover sm:flex"
            >
              <FileText size={18} /> PDF
            </button>
            <div className="flex-1" />
            <button
              onClick={send}
              disabled={!value.trim() || disabled}
              className={cn(
                "grid h-10 w-10 place-items-center rounded-full transition-all",
                value.trim()
                  ? "bg-g-ink text-white hover:scale-105 hover:shadow-lg"
                  : "bg-g-hover text-g-sub/60",
              )}
              aria-label="Send"
            >
              <ArrowUp size={20} />
            </button>
          </div>
        </div>
      </div>

      {chips && chips.length > 0 && (
        <div className="no-scrollbar -mx-3 mt-3 flex flex-nowrap items-center gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:mt-4 sm:flex-wrap sm:justify-center sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0">
          {chips.map((c, i) => (
            <button
              key={c.label}
              type="button"
              onClick={() => {
                if (c.onClick) {
                  c.onClick();
                  return;
                }
                setValue(c.value ?? "");
                requestAnimationFrame(() => ta.current?.focus());
              }}
              style={{ animationDelay: `${i * 45}ms` }}
              className="chip-in tactile group flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/80 px-4 py-2.5 text-sm text-g-ink ring-1 ring-black/10 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:py-2"
            >
              {c.icon && (
                <span className="text-g-sub transition-colors group-hover:text-g-blue">
                  {c.icon}
                </span>
              )}
              {c.label}
            </button>
          ))}
          {value && (
            <button
              onClick={() => setValue("")}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-g-sub hover:bg-white/80 sm:h-8 sm:w-8"
              aria-label="Clear"
            >
              <X size={16} />
            </button>
          )}
        </div>
      )}

      <input
        ref={imgIn}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={pdfIn}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-g-ink transition hover:bg-g-hover"
    >
      <span className="text-g-sub">{icon}</span>
      {label}
    </button>
  );
}
