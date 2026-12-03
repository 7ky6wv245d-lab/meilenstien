import { motion } from "motion/react";
import { fmtNum } from "@/lib/format";

interface Props {
  value: number;
  goal: number;
  size?: number;
  label: string;
}

export default function ProgressRing({ value, goal, size = 220, label }: Props) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, goal > 0 ? value / goal : 0);
  return (
    <div className="relative" style={{ width: size, height: size }} data-testid="progress-ring">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r - 18} stroke="var(--border)" strokeWidth={1} fill="none" strokeDasharray="2 6" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={pct >= 1 ? "var(--copper)" : "#52b788"}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: "drop-shadow(0 0 8px rgba(82,183,136,0.35))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="tnum font-serif text-4xl font-semibold" data-testid="progress-value">
          {fmtNum(value)}
        </span>
        <span className="tnum mt-1 text-xs text-muted-foreground">
          / {fmtNum(goal)} {label}
        </span>
        <span className="tnum mt-2 text-xs font-medium text-copper">{Math.round(pct * 100)} %</span>
      </div>
    </div>
  );
}
