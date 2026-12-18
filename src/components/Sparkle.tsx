import { useId } from "react";

export default function Sparkle({ size = 24, spin = false }: { size?: number; spin?: boolean }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" className={spin ? "animate-spin" : ""} style={spin ? { animationDuration: "2.4s" } : undefined}>
      <defs>
        <linearGradient id={id} x1="4" y1="24" x2="24" y2="4" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4285f4" />
          <stop offset=".5" stopColor="#9b72cb" />
          <stop offset="1" stopColor="#d96570" />
        </linearGradient>
      </defs>
      <path d="M14 0c.6 7.4 6.6 13.4 14 14-7.4.6-13.4 6.6-14 14C13.4 20.6 7.4 14.6 0 14 7.4 13.4 13.4 7.4 14 0Z" fill={`url(#${id})`} />
    </svg>
  );
}
