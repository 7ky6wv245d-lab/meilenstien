import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import { Award, Footprints, Heart, HeartHandshake, Lock, Map, MessageCircle, Mountain, Sparkles, Trophy } from "lucide-react";
import type { Me } from "@/lib/types";
import { fmtNum } from "@/lib/format";
import LevelAvatar from "@/components/LevelAvatar";
import LevelCardButton from "@/components/LevelCardButton";
import Crest from "@/components/Crest";

export const BADGES = [
  { id: "first_chapter", icon: Award },
  { id: "first_cleanup", icon: HeartHandshake },
  { id: "marathon", icon: Mountain },
  { id: "steps_100k", icon: Footprints },
  { id: "three_districts", icon: Map },
  { id: "voice", icon: MessageCircle },
  { id: "beloved", icon: Heart },
  { id: "explorer", icon: Trophy },
] as const;

const ATTRS = ["stamina", "care", "persistence", "community"] as const;

export default function CharacterSheet({ me }: { me: Me }) {
  const { t } = useTranslation();
  const c = me.character;
  const span = c.next_level ? c.next_level - c.level_floor : 1;
  const pct = c.next_level ? Math.min(100, ((c.xp - c.level_floor) / span) * 100) : 100;
  const nextTier = [3, 5, 7, 9].find((l) => l > c.level);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-surface" data-testid="character-sheet">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-copper/10 blur-3xl" />
      <div className="relative grid gap-8 p-6 md:grid-cols-[auto_1fr] md:p-8">
        <div className="flex flex-col items-center gap-3">
          <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 16 }}>
            <LevelAvatar src={me.avatar} level={c.level} size={132} testId="character-avatar" champion={!!me.champion} />
          </motion.div>
          <span className="rounded-full border border-copper/50 px-3 py-1 text-xs uppercase tracking-[0.2em] text-copper" data-testid="character-rank">
            {t(`levels.${c.level}`)}
          </span>
          <LevelCardButton className="h-8 rounded-full px-3 text-xs" />
        </div>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.25em] text-copper">{t("character.title")}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold italic md:text-5xl" data-testid="atelier-game-name">{me.game_name}</h1>
          <div className="mt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-serif text-lg" data-testid="character-level">{t("character.level", { n: c.level })}</span>
              <span className="tnum text-muted-foreground" data-testid="character-xp">{t("character.xp", { xp: fmtNum(c.xp) })}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-copper/70 to-copper" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground" data-testid="character-to-next">
              {c.next_level ? t("character.toNext", { n: fmtNum(c.next_level - c.xp), l: c.level + 1 }) : t("character.max")}
              {nextTier && <> · <Sparkles className="inline size-3 text-copper" /> {t("character.evolve", { n: nextTier })}</>}
            </p>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2" data-testid="character-attributes">
            {ATTRS.map((a, i) => (
              <div key={a} title={t(`character.${a}Hint`)}>
                <div className="flex justify-between text-xs">
                  <span>{t(`character.${a}`)}</span>
                  <span className="tnum text-muted-foreground">{c.attributes[a]}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <motion.div className="h-full bg-[#52b788]" initial={{ width: 0 }} animate={{ width: `${c.attributes[a]}%` }} transition={{ delay: 0.2 + i * 0.1, duration: 0.9 }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{t("character.howXp")}</p>
          <div className={`mt-4 flex items-center gap-3 rounded-lg border p-3 ${me.champion ? "border-[#c9963f]/50 bg-[#f1d58a]/10" : "border-dashed border-border"}`} data-testid="character-champion">
            <span className={me.champion ? "crest-glow" : "opacity-40 grayscale"}><Crest size={30} /></span>
            <div className="text-xs">
              <p className="font-serif text-sm">{me.champion ? t("champion.wears", { d: me.champion }) : t("champion.badge")}</p>
              <p className="text-muted-foreground">{me.champion ? t("champion.text", { d: me.champion }) : t("champion.hook")}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-border p-6 md:px-8">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="font-serif text-xl">{t("character.badges")}</h3>
          <span className="tnum text-xs text-muted-foreground" data-testid="character-districts">{t("character.districts", { n: c.districts.length })}</span>
        </div>
        <div className="grid grid-cols-4 gap-3 md:grid-cols-8">
          {BADGES.map(({ id, icon: Icon }, i) => {
            const got = c.badges.includes(id);
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                whileHover={got ? { y: -4, rotate: -3 } : undefined}
                className="flex flex-col items-center gap-1.5 text-center"
                title={t(`badges.${id}.1`)}
                data-testid={`badge-${id}${got ? "-earned" : "-locked"}`}
              >
                <span className={`flex size-12 items-center justify-center rounded-full border ${got ? "border-copper bg-copper/15 text-copper shadow-[0_0_16px_rgba(212,163,115,0.3)]" : "border-border text-muted-foreground/40"}`}>
                  {got ? <Icon className="size-5" /> : <Lock className="size-4" />}
                </span>
                <span className={`text-[10px] leading-tight ${got ? "" : "text-muted-foreground/60"}`}>{t(`badges.${id}.0`)}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
