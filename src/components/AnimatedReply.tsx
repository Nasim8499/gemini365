import { useEffect, useRef, useState } from "react";
import LinkText from "./LinkText";

/** Reveal grapheme clusters, so Bangla vowel marks are never split. */
export default function AnimatedReply({ text, animate = true }: { text: string; animate?: boolean }) {
  const [visible, setVisible] = useState(animate ? "" : text);
  const shown = useRef("");
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const complete = () => { cancelAnimationFrame(frame); shown.current = text; setVisible(text); };
    if (!animate || preference.matches) { complete(); return; }
    const segments = Array.from(new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(text), item => item.segment);
    const prefix = text.startsWith(shown.current) ? shown.current : "";
    let count = Array.from(new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(prefix)).length;
    shown.current = prefix;
    setVisible(prefix);
    let previous = 0;
    let budget = 0;
    const tick = (now: number) => {
      if (previous) budget += (now - previous) * Math.max(0.09, segments.length / 15000);
      previous = now;
      const step = Math.floor(budget);
      if (step) {
        budget -= step;
        count = Math.min(segments.length, count + step);
        shown.current = segments.slice(0, count).join("");
        setVisible(shown.current);
      }
      if (count < segments.length) frame = requestAnimationFrame(tick);
    };
    const changed = () => { if (preference.matches) complete(); };
    preference.addEventListener("change", changed);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); preference.removeEventListener("change", changed); };
  }, [text, animate]);
  const revealing = animate && visible !== text;
  return (
    <span className="visamotion-reply whitespace-pre-wrap break-words" lang="bn" data-testid="animated-reply" data-revealing={revealing}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true"><LinkText text={animate ? visible : text} />{revealing && <span className="visamotion-caret" />}</span>
    </span>
  );
}
