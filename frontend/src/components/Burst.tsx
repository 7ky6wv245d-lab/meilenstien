import { motion } from "motion/react";

const COLORS = ["#d4a373", "#52b788", "#e6c16a", "#2d6a4f", "#9fb8ad"];

// A short celebratory burst of copper and green flecks.
export default function Burst({ count = 26 }: { count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2;
        const r = 120 + (i % 5) * 22;
        return (
          <motion.span
            key={i}
            className="absolute rounded-sm"
            style={{ width: 6 + (i % 3) * 2, height: 3 + (i % 2) * 3, background: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r + 40, opacity: 0, rotate: 360 + i * 20 }}
            transition={{ duration: 1.4 + (i % 4) * 0.15, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          />
        );
      })}
    </div>
  );
}
