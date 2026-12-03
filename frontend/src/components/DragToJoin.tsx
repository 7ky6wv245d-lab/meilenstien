import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  onJoin: () => void;
  busy?: boolean;
  label?: string;
}

// Drag the brass handle across the track to commit. Keyboard / tap fallback via the handle's Enter key.
export default function DragToJoin({ onJoin, busy, label }: Props) {
  const { t } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [armed, setArmed] = useState(false);
  const fill = useTransform(x, (v) => v + 52);

  const max = () => (trackRef.current ? trackRef.current.offsetWidth - 56 : 240);

  return (
    <div
      ref={trackRef}
      className="relative h-14 w-full select-none overflow-hidden rounded-full border border-copper/40 bg-surface"
      data-testid="drag-to-join"
    >
      <motion.div className="absolute inset-y-0 left-0 rounded-full bg-primary/40" style={{ width: fill }} />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center pl-10 text-sm tracking-wide text-muted-foreground">
        {armed ? t("room.release") : (label ?? t("room.dragToJoin"))}
      </span>
      <motion.button
        type="button"
        drag={busy ? false : "x"}
        dragConstraints={trackRef}
        dragElastic={0.02}
        dragMomentum={false}
        style={{ x }}
        onDrag={() => setArmed(x.get() > max() * 0.75)}
        onDragEnd={() => {
          if (x.get() > max() * 0.75) {
            animate(x, max(), { duration: 0.15 });
            onJoin();
          } else {
            animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
          }
          setArmed(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onJoin();
        }}
        aria-label={t("room.dragToJoin")}
        data-testid="drag-to-join-handle"
        className="absolute left-1 top-1 flex size-12 cursor-grab items-center justify-center rounded-full bg-copper text-background shadow-lg active:cursor-grabbing"
      >
        {armed ? <Check className="size-5" /> : <ArrowRight className="size-5" />}
      </motion.button>
    </div>
  );
}
