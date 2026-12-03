import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import Crest from "@/components/Crest";

// Character frames evolve with the level: bronze → copper → silver → gold → aurora.
export function tier(level: number) {
  if (level >= 9) return { ring: "conic-gradient(from 0deg, #d4a373, #52b788, #9fb8ad, #e6c16a, #d4a373)", glow: "0 0 28px rgba(230,193,106,0.55)", spin: true };
  if (level >= 7) return { ring: "conic-gradient(from 0deg, #e6c16a, #fff1c2, #b8862f, #e6c16a)", glow: "0 0 22px rgba(230,193,106,0.45)", spin: true };
  if (level >= 5) return { ring: "conic-gradient(from 0deg, #cfd6d2, #f3f4f1, #8f9994, #cfd6d2)", glow: "0 0 16px rgba(207,214,210,0.3)", spin: false };
  if (level >= 3) return { ring: "linear-gradient(135deg, #d4a373, #8a5a35)", glow: "0 0 10px rgba(212,163,115,0.25)", spin: false };
  return { ring: "linear-gradient(135deg, #8a6a4a, #4a3a2a)", glow: "none", spin: false };
}

interface Props {
  src: string;
  level: number;
  size?: number;
  showChip?: boolean;
  className?: string;
  testId?: string;
  champion?: boolean;
}

export default function LevelAvatar({ src, level, size = 36, showChip = true, className, testId, champion }: Props) {
  const { t } = useTranslation();
  const tr = tier(level);
  const pad = Math.max(2, Math.round(size / 18));
  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }} data-testid={testId}>
      <motion.span
        className="absolute inset-0 rounded-full"
        style={{ background: tr.ring, boxShadow: tr.glow }}
        animate={tr.spin ? { rotate: 360 } : undefined}
        transition={tr.spin ? { duration: 8, repeat: Infinity, ease: "linear" } : undefined}
      />
      <img src={src} alt="" className="absolute rounded-full bg-background object-cover" style={{ inset: pad, width: size - pad * 2, height: size - pad * 2 }} />
      {champion && (
        <span className="crest-glow absolute -left-1 -top-1.5" title={t("champion.badge")} data-testid={testId ? `${testId}-crest` : undefined}>
          <Crest size={Math.max(14, Math.round(size * 0.42))} />
        </span>
      )}
      {showChip && (
        <span
          title={t("character.level", { n: level })}
          className="tnum absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border border-background bg-copper font-semibold text-background"
          style={{ minWidth: Math.max(16, size * 0.42), height: Math.max(16, size * 0.42), fontSize: Math.max(9, size * 0.22) }}
        >
          {level}
        </span>
      )}
    </span>
  );
}
