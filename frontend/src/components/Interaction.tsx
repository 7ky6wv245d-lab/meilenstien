import { useEffect, useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";

// The page as a running track: a thin copper lane at the top fills with scroll, a runner dot leads it.
export function ScrollTrack() {
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const left = useTransform(p, (v) => `${v * 100}%`);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-40 h-[2px] bg-white/5" aria-hidden data-testid="scroll-track">
      <motion.div className="h-full origin-left bg-gradient-to-r from-[#52b788] via-copper to-[#f1d58a]" style={{ scaleX: p }} />
      <motion.span
        className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f1d58a] shadow-[0_0_12px_3px_rgba(241,213,138,0.7)]"
        style={{ left }}
      />
    </div>
  );
}

// A soft brush of light following the pointer (desktop only, hidden on touch via CSS).
export function PointerGlow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        ref.current?.style.setProperty("--px", `${e.clientX}px`);
        ref.current?.style.setProperty("--py", `${e.clientY}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} className="pointer-glow" aria-hidden />;
}

// Subtle 3D tilt + light sheen that follows the pointer across a card.
export function Tilt({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg)`;
    el.style.setProperty("--tx", `${x * 100}%`);
    el.style.setProperty("--ty", `${y * 100}%`);
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} className={`tilt relative rounded-lg ${className ?? ""}`} onPointerMove={onMove} onPointerLeave={reset}>
      {children}
      <span className="tilt-shine" />
    </div>
  );
}
