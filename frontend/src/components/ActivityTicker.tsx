import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { ActivityItem } from "@/lib/types";
import { timeAgo, title } from "@/lib/format";
import LevelAvatar from "@/components/LevelAvatar";

// A slow live marquee of what the community is doing right now — the social signal.
export default function ActivityTicker() {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ["activity"], queryFn: () => apiGet<ActivityItem[]>("/activity?limit=20"), refetchInterval: 30_000 });
  const items = q.isError ? [] : (q.data ?? []);
  if (items.length === 0) return null;
  const loop = [...items, ...items];
  return (
    <div className="group relative flex items-center overflow-hidden border-y border-border bg-surface/70 py-2.5 backdrop-blur" data-testid="activity-ticker">
      <span className="relative z-10 ml-4 mr-2 flex shrink-0 items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-copper md:ml-8">
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-copper opacity-70" /><span className="relative inline-flex size-2 rounded-full bg-copper" /></span>
        {t("ticker.live")}
      </span>
      <div className="flex w-max animate-marquee gap-10 group-hover:[animation-play-state:paused]">
        {loop.map((a, i) => (
          <Link key={i} to={`/challenges/${a.challenge_id}`} className="flex shrink-0 items-center gap-2.5 text-sm transition-colors hover:text-copper" data-testid={i < items.length ? `ticker-item-${i}` : undefined}>
            <LevelAvatar src={a.avatar} level={a.level} size={26} champion={a.champion} />
            <span className="font-serif italic">{a.game_name}</span>
            <span className="text-muted-foreground">
              {t(`ticker.${a.kind}`, { c: title({ title_de: a.challenge_title_de, title_en: a.challenge_title_en }) })}
              {a.district && ` · ${a.district}`} · {timeAgo(a.at)}
            </span>
          </Link>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent" />
    </div>
  );
}
