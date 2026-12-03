import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { apiGet } from "@/lib/api";
import type { Rivalry } from "@/lib/types";
import { fmtMonth, fmtNum } from "@/lib/format";
import Crest from "@/components/Crest";
import { cn } from "@/lib/utils";

export function useRivalry() {
  return useQuery({ queryKey: ["rivalry"], queryFn: () => apiGet<Rivalry>("/rivalry"), refetchInterval: 60_000 });
}

export default function RivalryBoard({ compact, className }: { compact?: boolean; className?: string }) {
  const { t } = useTranslation();
  const q = useRivalry();
  const r = q.isError ? undefined : q.data;
  if (!r) return <div className={cn("h-72 animate-pulse rounded-xl bg-surface", className)} />;
  const rows = r.standings.slice(0, compact ? 5 : 12);
  const top = Math.max(1, r.standings[0]?.points ?? 1);

  return (
    <section className={cn("rounded-xl border border-border bg-surface p-5 md:p-6", className)} data-testid="rivalry-board">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-copper">{t("rivalry.month", { m: fmtMonth(r.month) })}</p>
          <h3 className="mt-1 font-serif text-2xl">{t("rivalry.title")}</h3>
        </div>
        <span className="tnum shrink-0 rounded-full border border-copper/40 bg-copper/10 px-3 py-1 text-xs text-copper" data-testid="rivalry-days-left">
          {r.days_left === 0 ? t("rivalry.lastDay") : t("rivalry.daysLeft", { n: r.days_left })}
        </span>
      </div>
      {!compact && <p className="mt-2 text-sm text-muted-foreground">{t("rivalry.subtitle")}</p>}

      {r.reigning && (
        <div className="mt-5 flex items-center gap-4 rounded-lg border border-[#c9963f]/40 bg-[#f1d58a]/15 p-3" data-testid="rivalry-reigning">
          <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }} className="crest-glow">
            <Crest size={40} />
          </motion.div>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("rivalry.reigning")}</p>
            <p className="truncate font-serif text-lg" data-testid="rivalry-reigning-district">{r.reigning.district}</p>
            <p className="tnum text-xs text-muted-foreground">{t("rivalry.crestOf", { m: fmtMonth(r.reigning.month) })} · {t("rivalry.points", { n: r.reigning.points })}</p>
          </div>
        </div>
      )}

      <ol className="mt-5 space-y-2.5" data-testid="rivalry-standings">
        {rows.map((row, i) => (
          <li key={row.district} className="grid grid-cols-[20px_1fr_auto] items-center gap-3" data-testid={`rivalry-row-${i}`}>
            <span className={cn("tnum text-xs", i === 0 && row.points > 0 ? "font-semibold text-copper" : "text-muted-foreground")}>{i + 1}</span>
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">{row.district}{i === 0 && row.points > 0 && <span className="ml-2 text-[10px] uppercase tracking-wider text-copper">{t("rivalry.leader")}</span>}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <motion.div
                  className={cn("h-full rounded-full", i === 0 ? "bg-gradient-to-r from-[#52b788] to-copper" : "bg-[#52b788]/70")}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(row.points / top) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
            <span className="tnum text-xs text-muted-foreground">{fmtNum(row.points)}</span>
          </li>
        ))}
      </ol>
      {r.standings[0]?.points === 0 && <p className="mt-3 text-xs text-muted-foreground">{t("rivalry.empty")}</p>}
      <p className="mt-4 text-[11px] text-muted-foreground">{t("rivalry.rules")}</p>
      <p className="mt-1 text-[11px] text-copper">{t("champion.hook")}</p>

      {!compact && (
        <div className="mt-6 border-t border-border pt-5" data-testid="rivalry-hall">
          <h4 className="font-serif text-lg">{t("rivalry.hall")}</h4>
          {r.champions.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">{t("rivalry.noHall")}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {r.champions.map((c) => (
                <li key={c.month} className="flex items-center gap-3 text-sm" data-testid={`champion-${c.month}`}>
                  <Crest size={20} />
                  <span className="w-32 shrink-0 text-xs text-muted-foreground">{fmtMonth(c.month)}</span>
                  <span className="flex-1 truncate">{c.district}</span>
                  <span className="tnum text-xs text-muted-foreground">{t("rivalry.points", { n: c.points })}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
