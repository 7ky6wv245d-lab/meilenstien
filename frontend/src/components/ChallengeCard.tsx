import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import { CalendarDays, MapPin, Users } from "lucide-react";
import type { Challenge } from "@/lib/types";
import { fmtDate, fmtNum, title, unitLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Tilt } from "@/components/Interaction";

const TYPE_TINT: Record<string, string> = {
  run: "text-[var(--type-run)]",
  cleanup: "text-[var(--type-cleanup)]",
  steps: "text-copper",
};

export default function ChallengeCard({ c, joined, className }: { c: Challenge; joined?: boolean; className?: string }) {
  const { t } = useTranslation();
  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className={className}>
      <Tilt className="h-full">
      <Link
        to={`/challenges/${c.id}`}
        data-testid={`challenge-card-${c.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors duration-300 hover:border-copper/50"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
          {c.cover_image && (
            <img
              src={c.cover_image}
              alt=""
              loading="lazy"
              className="size-full object-cover opacity-80 grayscale-[35%] transition-transform duration-700 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
          <span className={cn("absolute left-3 top-3 rounded-full bg-background/80 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider backdrop-blur", TYPE_TINT[c.type])}>
            {t(`types.${c.type}`)}
          </span>
          {joined && (
            <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[11px] font-medium" data-testid="challenge-card-joined">
              {t("challenges.joined")}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <h3 className="font-serif text-lg font-semibold leading-snug">{title(c)}</h3>
          <div className="mt-auto space-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <MapPin className="size-3.5" /> {c.location}
            </div>
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" /> {fmtDate(c.start_date)} – {fmtDate(c.end_date)}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
            <span className="tnum font-medium text-foreground">
              {c.unit === "rsvp" ? t("types.cleanup") : `${fmtNum(c.goal)} ${unitLabel(c.unit)}`}
            </span>
            <span className="tnum flex items-center gap-1 text-muted-foreground">
              <Users className="size-3.5" /> {c.participant_count}
            </span>
          </div>
        </div>
      </Link>
      </Tilt>
    </motion.div>
  );
}
