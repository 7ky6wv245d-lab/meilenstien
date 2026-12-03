import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import type { Challenge, Participation, Post, Stats } from "@/lib/types";
import { HERO, description, fmtDate, fmtNum, title, unitLabel } from "@/lib/format";
import { PORTRAITS } from "@/lib/portraits";
import { buttonVariants } from "@/components/ui/button";
import ChallengeCard from "@/components/ChallengeCard";
import DragToJoin from "@/components/DragToJoin";
import PostCard from "@/components/PostCard";
import ActivityTicker from "@/components/ActivityTicker";
import ImpactMap from "@/components/ImpactMap";
import RivalryBoard from "@/components/RivalryBoard";
import { InstallButton } from "@/components/InstallPrompt";
import { cn } from "@/lib/utils";
import Blend from "@/components/Blend";

const QUEST_KM = 1000;

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
};

export default function Landing() {
  const { t } = useTranslation();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
  const fadeOut = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const stats = useQuery({ queryKey: ["stats"], queryFn: () => apiGet<Stats>("/stats") });
  const challenges = useQuery({ queryKey: ["challenges", "all"], queryFn: () => apiGet<Challenge[]>("/challenges") });
  const posts = useQuery({ queryKey: ["posts"], queryFn: () => apiGet<Post[]>("/posts?limit=30") });

  const list = challenges.isError ? [] : (challenges.data ?? []);
  const featured = list.find((c) => c.type === "run") ?? list[0];
  const rest = list.filter((c) => c.id !== featured?.id).slice(0, 3);
  const wall = (posts.isError ? [] : (posts.data ?? [])).slice(0, 3);
  const s = stats.isError ? undefined : stats.data;

  const join = useMutation({
    mutationFn: (id: string) => apiPost<Participation>(`/challenges/${id}/join`),
    onSuccess: (_, id) => {
      toast.success(t("room.joined"));
      void qc.invalidateQueries({ queryKey: ["challenges"] });
      navigate(`/challenges/${id}`);
    },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });

  return (
    <div>
      <div className="zone-dawn pb-2">
      {/* Hero */}
      <section ref={heroRef} className="relative h-[92vh] min-h-[560px] overflow-hidden" data-testid="landing-hero">
        <motion.img src={HERO} alt="" style={{ y: imgY }} className="absolute inset-0 size-full scale-110 object-cover object-center opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/30" />
        <div className="grain absolute inset-0" />
        <motion.div style={{ y: textY, opacity: fadeOut }} className="relative mx-auto flex h-full max-w-[1280px] flex-col justify-center px-5 md:px-8">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-6 text-xs uppercase tracking-[0.3em] text-copper">
            {t("landing.eyebrow")}
          </motion.p>
          <h1 className="max-w-3xl font-serif text-5xl font-semibold leading-[1.02] md:text-7xl lg:text-8xl">
            <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="block">
              {t("landing.title1")}
            </motion.span>
            <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="block italic text-copper">
              {t("landing.title2")}
            </motion.span>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-8 max-w-xl text-base leading-relaxed text-foreground/80 md:text-lg">
            {t("landing.lead")}
          </motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-10">
            <Link
              to={isSignedIn ? "/challenges" : "/sign-up"}
              className={cn(buttonVariants({ size: "lg" }), "h-12 gap-2 rounded-full px-7 text-base transition-transform duration-200 hover:translate-x-1")}
              data-testid="hero-cta"
            >
              {isSignedIn ? t("landing.ctaSignedIn") : t("landing.cta")} <ArrowRight className="size-4" />
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Impact */}
      <section className="mx-auto max-w-[1280px] px-5 md:px-8" data-testid="impact-section">
        <motion.div {...fade} className="-mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-5">
          {([
            ["members", s?.members],
            ["km", s?.km],
            ["steps", s?.steps],
            ["cleanups", s?.cleanups],
            ["certificates", s?.certificates],
          ] as const).map(([k, v]) => (
            <div key={k} className="bg-surface/95 p-5 backdrop-blur md:p-6" data-testid={`stat-${k}`}>
              <div className="tnum font-serif text-3xl font-semibold md:text-4xl">{v === undefined ? "—" : fmtNum(v)}</div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{t(`landing.${k}`)}</div>
            </div>
          ))}
        </motion.div>
        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center">
          <p className="text-xs text-muted-foreground md:w-1/3">{t("landing.impact")}</p>
          <div className="flex-1" data-testid="city-quest">
            <div className="flex items-baseline justify-between text-xs">
              <span className="uppercase tracking-[0.2em] text-copper">{t("quest.title")} · {t("quest.text", { goal: fmtNum(QUEST_KM) })}</span>
              <span className="tnum text-muted-foreground" data-testid="city-quest-value">{t("quest.done", { n: fmtNum(s?.km ?? 0) })}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#52b788] to-copper" initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, ((s?.km ?? 0) / QUEST_KM) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
            </div>
          </div>
        </div>
      </section>

      <div className="mt-16"><ActivityTicker /></div>
      </div>
      <Blend to="dusk" />

      {/* Manifesto */}
      <section className="mx-auto mt-6 grid max-w-[1280px] gap-12 px-5 md:grid-cols-12 md:px-8" data-testid="manifesto-section">
        <motion.div {...fade} className="md:col-span-4">
          <h2 className="font-serif text-4xl font-semibold md:text-5xl">{t("landing.manifestoTitle")}</h2>
          <p className="mt-6 font-serif text-2xl italic leading-snug text-copper" data-testid="manifesto-canvas">{t("landing.canvasTitle")}</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-foreground/70">{t("landing.canvasText")}</p>
        </motion.div>
        <div className="space-y-12 md:col-span-7 md:col-start-6">
          {[1, 2, 3].map((n) => (
            <motion.div {...fade} key={n} className="grid grid-cols-[48px_1fr] gap-4">
              <span className="font-serif text-2xl italic text-copper">0{n}</span>
              <div>
                <h3 className="font-serif text-2xl font-semibold">{t(`landing.m${n}t`)}</h3>
                <p className="mt-3 leading-relaxed text-foreground/75">{t(`landing.m${n}`)}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured && (
        <section className="mx-auto mt-32 max-w-[1280px] px-5 md:px-8" data-testid="featured-section">
          <motion.div {...fade} className="grid overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-2">
            <div className="relative min-h-[280px]">
              {featured.cover_image && <img src={featured.cover_image} alt="" className="absolute inset-0 size-full object-cover opacity-75" />}
              <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent md:bg-gradient-to-r md:from-transparent md:to-surface" />
            </div>
            <div className="flex flex-col gap-5 p-6 md:p-10">
              <span className="text-xs uppercase tracking-[0.25em] text-copper">{t("landing.featured")}</span>
              <h2 className="font-serif text-3xl font-semibold md:text-4xl">{title(featured)}</h2>
              <p className="leading-relaxed text-foreground/75">{description(featured)}</p>
              <div className="tnum flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>{featured.location}</span>
                <span>{fmtDate(featured.start_date)} – {fmtDate(featured.end_date)}</span>
                {featured.unit !== "rsvp" && <span>{fmtNum(featured.goal)} {unitLabel(featured.unit)}</span>}
              </div>
              <div className="mt-2 max-w-sm">
                <DragToJoin
                  busy={join.isPending}
                  label={isSignedIn ? undefined : t("room.signInToJoin")}
                  onJoin={() => (isSignedIn ? join.mutate(featured.id) : navigate("/sign-up"))}
                />
              </div>
            </div>
          </motion.div>
        </section>
      )}

      {/* Impact map */}
      <section className="mx-auto mt-32 max-w-[1280px] px-5 md:px-8" data-testid="landing-map-section">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <motion.div {...fade}>
            <h2 className="font-serif text-3xl font-semibold md:text-4xl">{t("map.landingTitle")}</h2>
            <p className="mt-3 max-w-xl text-foreground/75">{t("map.landingText")}</p>
          </motion.div>
          <Link to="/map" className="flex items-center gap-1 text-sm text-copper hover:underline" data-testid="landing-to-map">
            {t("map.full")} <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <ImpactMap height={480} interactive={false} className="lg:col-span-8" />
          <RivalryBoard compact className="lg:col-span-4" />
        </div>
      </section>

      {/* Upcoming */}
      <section className="mx-auto mt-28 max-w-[1280px] px-5 md:px-8" data-testid="upcoming-section">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-serif text-3xl font-semibold">{t("landing.upcoming")}</h2>
          <Link to="/challenges" className="flex items-center gap-1 text-sm text-copper hover:underline" data-testid="landing-see-all">
            {t("landing.seeAll")} <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {rest.map((c, i) => (
            <motion.div {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} key={c.id} className={i === 1 ? "md:translate-y-8" : ""}>
              <ChallengeCard c={c} />
            </motion.div>
          ))}
          {challenges.isPending && [0, 1, 2].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-surface" />)}
        </div>
      </section>

      {/* Persona */}
      <section className="mx-auto mt-36 grid max-w-[1280px] items-center gap-12 px-5 md:grid-cols-2 md:px-8" data-testid="persona-section">
        <motion.div {...fade} className="relative h-72">
          {PORTRAITS.slice(0, 5).map((p, i) => (
            <motion.img
              key={p}
              src={p}
              alt=""
              whileHover={{ y: -10, rotate: 0, zIndex: 10 }}
              className="absolute size-40 rounded-full object-cover shadow-[0_12px_32px_rgba(60,50,30,0.22)] ring-2 ring-copper/50"
              style={{ left: `${i * 16}%`, top: i % 2 ? "30%" : "4%", rotate: (i - 2) * 4 }}
            />
          ))}
        </motion.div>
        <motion.div {...fade}>
          <h2 className="font-serif text-4xl font-semibold">{t("landing.personaTitle")}</h2>
          <p className="mt-5 max-w-lg leading-relaxed text-foreground/75">{t("landing.personaText")}</p>
          <p className="mt-6 font-serif text-xl italic text-copper">„Hüterin des Tiergartens", „Fährmann der Havel" …</p>
          <p className="mt-6 max-w-lg text-sm text-muted-foreground">{t("character.howXp")}</p>
          <div className="mt-5 flex gap-1.5" data-testid="landing-level-ladder">
            {Array.from({ length: 10 }).map((_, i) => (
              <motion.span key={i} title={t(`levels.${i + 1}`)} initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                className="w-6 origin-bottom rounded-sm bg-copper" style={{ height: 8 + i * 4, opacity: 0.3 + i * 0.07 }} />
            ))}
          </div>
        </motion.div>
      </section>

      {/* Install */}
      <section className="mx-auto mt-28 max-w-[1280px] px-5 md:px-8" data-testid="landing-install-section">
        <motion.div {...fade} className="flex flex-col items-start gap-5 rounded-xl border border-border bg-surface p-6 md:flex-row md:items-center md:p-8">
          <img src="/icon-192.png" alt="" className="size-16 rounded-2xl shadow-[0_12px_32px_rgba(60,50,30,0.22)]" />
          <div className="flex-1">
            <h3 className="font-serif text-2xl">{t("install.title")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("install.text")}</p>
          </div>
          <InstallButton variant="default" className="rounded-full" />
        </motion.div>
      </section>

      {/* Wall preview */}
      <section className="mx-auto mt-36 max-w-[1280px] px-5 md:px-8" data-testid="wall-preview-section">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-serif text-3xl font-semibold">{t("landing.wall")}</h2>
          <Link to="/community" className="flex items-center gap-1 text-sm text-copper hover:underline" data-testid="landing-to-wall">
            {t("landing.toWall")} <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {wall.map((p) => (
            <motion.div {...fade} key={p.id}>
              <PostCard post={p} compact />
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
