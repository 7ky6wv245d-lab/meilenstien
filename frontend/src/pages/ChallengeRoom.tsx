import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowLeft, Award, CalendarDays, Gift, Lock, MapPin } from "lucide-react";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import type { ChallengeDetail, CompletionResult, Participation } from "@/lib/types";
import { description, fmtDate, fmtNum, title, unitLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DragToJoin from "@/components/DragToJoin";
import ProgressRing from "@/components/ProgressRing";
import MedalReveal from "@/components/MedalReveal";
import LevelAvatar from "@/components/LevelAvatar";
import StepImport from "@/components/StepImport";
import LevelUpDialog from "@/components/LevelUpDialog";
import { buzz } from "@/lib/pwa";

export default function ChallengeRoom() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [reveal, setReveal] = useState<CompletionResult | null>(null);
  const [levelUp, setLevelUp] = useState<number | null>(null);

  const q = useQuery({ queryKey: ["challenge", id], queryFn: () => apiGet<ChallengeDetail>(`/challenges/${id}`) });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["challenge", id] });
    void qc.invalidateQueries({ queryKey: ["challenges"] });
    void qc.invalidateQueries({ queryKey: ["my-parts"] });
    void qc.invalidateQueries({ queryKey: ["stats"] });
    void qc.invalidateQueries({ queryKey: ["me"] });
  };
  const onDone = (r: CompletionResult) => {
    refresh();
    buzz(r.certificate ? [30, 60, 30, 60, 90] : 25);
    if (r.certificate) {
      setReveal(r);
      void qc.invalidateQueries({ queryKey: ["certificates"] });
      void qc.invalidateQueries({ queryKey: ["vouchers"] });
    } else if (r.level_up) setLevelUp(r.level_up);
    else toast.success(t("room.logged"));
  };
  const onErr = (e: unknown) => toast.error(errorMessage(e, t("common.error")));

  const join = useMutation({ mutationFn: () => apiPost<Participation>(`/challenges/${id}/join`), onSuccess: () => { buzz(40); toast.success(t("room.joined")); refresh(); }, onError: onErr });
  const withdraw = useMutation({ mutationFn: () => apiPost(`/challenges/${id}/withdraw`), onSuccess: () => { toast(t("room.withdrawn")); refresh(); }, onError: onErr });
  const log = useMutation({
    mutationFn: (n: number) => apiPost<CompletionResult>(`/challenges/${id}/progress`, { amount: n }),
    onSuccess: (r) => { setAmount(""); onDone(r); },
    onError: onErr,
  });
  const checkIn = useMutation({ mutationFn: () => apiPost<CompletionResult>(`/challenges/${id}/complete`), onSuccess: onDone, onError: onErr });

  if (q.isPending)
    return <div className="mx-auto mt-20 h-96 max-w-[1280px] animate-pulse rounded-xl bg-surface px-8" />;
  if (q.isError || !q.data)
    return (
      <div className="mx-auto max-w-[1280px] px-5 py-24 text-center md:px-8">
        <p className="text-muted-foreground">{t("common.offline")}</p>
        <Link to="/challenges" className="mt-4 inline-block text-copper">{t("room.back")}</Link>
      </div>
    );

  const { challenge: c, participants, me } = q.data;
  const quick = c.unit === "steps" ? [1000, 2500, 5000] : [1, 3, 5];
  const started = c.start_date <= new Date().toISOString().slice(0, 10);

  return (
    <div>
      <section className="relative h-[46vh] min-h-[320px] overflow-hidden">
        {c.cover_image && <img src={c.cover_image} alt="" className="absolute inset-0 size-full object-cover opacity-60" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/10" />
        <div className="relative mx-auto flex h-full max-w-[1280px] flex-col justify-end px-5 pb-10 md:px-8">
          <Link to="/challenges" className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" data-testid="room-back-link">
            <ArrowLeft className="size-4" /> {t("room.back")}
          </Link>
          <span className="text-xs uppercase tracking-[0.25em] text-copper">{t(`types.${c.type}`)}{!c.official && ` · ${t("challenges.tabProposals")}`}</span>
          <h1 className="mt-2 max-w-3xl font-serif text-4xl font-semibold md:text-6xl" data-testid="room-title">{title(c)}</h1>
          <div className="tnum mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><MapPin className="size-4" />{c.location}{c.district && c.district !== c.location && ` · ${c.district}`}</span>
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />{fmtDate(c.start_date)} – {fmtDate(c.end_date)}</span>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1280px] gap-10 px-5 md:px-8 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <p className="text-lg leading-relaxed text-foreground/80">{description(c)}</p>

          {/* The one primary action */}
          <div className="rounded-xl border border-border bg-surface p-6 md:p-8" data-testid="room-action-panel">
            {c.status === "proposed" && <p className="mb-4 text-sm text-copper">{t("room.proposalNote")}</p>}
            {!me ? (
              <div className="max-w-md">
                <DragToJoin
                  busy={join.isPending}
                  label={isSignedIn ? undefined : t("room.signInToJoin")}
                  onJoin={() => (isSignedIn ? join.mutate() : navigate("/sign-in"))}
                />
              </div>
            ) : me.completed ? (
              <div className="flex flex-col items-start gap-4">
                <span className="flex items-center gap-2 font-serif text-2xl text-copper"><Award className="size-6" /> {t("room.completed")}</span>
                {me.certificate_id && (
                  <Link to={`/certificate/${me.certificate_id}`} className="text-sm underline underline-offset-4" data-testid="room-certificate-link">
                    {t("reveal.view")}
                  </Link>
                )}
              </div>
            ) : c.status !== "open" ? (
              <p className="text-sm text-muted-foreground" data-testid="room-waitlisted">{t("challenges.supported")}</p>
            ) : c.unit === "rsvp" ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">{started ? t("room.checkInHint") : t("room.notStarted", { d: fmtDate(c.start_date) })}</p>
                <Button size="lg" className="h-12 rounded-full px-6" disabled={!started || checkIn.isPending} onClick={() => checkIn.mutate()} data-testid="room-check-in-button">
                  {t("room.checkIn")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-8 md:flex-row md:items-center">
                <ProgressRing value={me.progress} goal={c.goal} label={unitLabel(c.unit)} />
                <div className="w-full flex-1 space-y-4">
                  <p className="font-serif text-xl">{t("room.log")}</p>
                  <div className="flex flex-wrap gap-2">
                    {quick.map((n) => (
                      <motion.button
                        whileTap={{ scale: 0.92 }}
                        key={n}
                        disabled={log.isPending}
                        onClick={() => log.mutate(n)}
                        data-testid={`room-quick-log-${n}`}
                        className="tnum rounded-full border border-border px-4 py-2 text-sm transition-colors duration-200 hover:border-copper hover:text-copper"
                      >
                        +{fmtNum(n)}
                      </motion.button>
                    ))}
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const n = Number(amount);
                      if (n > 0) log.mutate(n);
                    }}
                  >
                    <Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`${t("room.logPlaceholder")} (${unitLabel(c.unit)})`} data-testid="room-log-input" />
                    <Button type="submit" disabled={log.isPending} data-testid="room-log-submit">{t("room.log")}</Button>
                  </form>
                </div>
              </div>
            )}
            {me && !me.completed && c.unit === "steps" && c.status === "open" && (
              <div className="mt-8 border-t border-border pt-6">
                <p className="mb-2 font-serif text-lg">{t("steps.title")}</p>
                <StepImport compact />
              </div>
            )}
            {me && !me.completed && (
              <button onClick={() => withdraw.mutate()} className="mt-6 text-xs text-muted-foreground underline-offset-4 hover:text-destructive hover:underline" data-testid="room-withdraw-button">
                {t("room.withdraw")}
              </button>
            )}
          </div>
        </div>

        <aside className="space-y-8 lg:col-span-4 lg:col-start-9">
          <div className="rounded-xl border border-border bg-surface p-5" data-testid="room-rewards">
            <h3 className="mb-4 text-xs uppercase tracking-[0.2em] text-muted-foreground">{t("room.reward")}</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3"><Award className="size-4 text-copper" />{t("room.rewardCert")}</li>
              {c.voucher_partner && <li className="flex items-center gap-3"><Gift className="size-4 text-copper" />{t("room.rewardVoucher", { p: c.voucher_partner })}</li>}
              <li className="flex items-center gap-3 text-muted-foreground"><Lock className="size-4" />{t("room.rewardMedal")}</li>
            </ul>
          </div>
          <div data-testid="room-participants">
            <h3 className="mb-4 flex items-baseline justify-between font-serif text-xl">
              {t("room.cohort")} <span className="tnum text-sm text-muted-foreground">{participants.length}</span>
            </h3>
            {participants.length === 0 && <p className="text-sm text-muted-foreground">{t("room.noParticipants")}</p>}
            <ul className="space-y-1">
              {participants.map((p, i) => (
                <li key={i} className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-surface">
                  <LevelAvatar src={p.avatar} level={p.level} size={36} champion={p.champion} />
                  <span className="flex-1 truncate font-serif text-sm italic">{p.game_name}</span>
                  {p.completed ? (
                    <Award className="size-4 text-copper" />
                  ) : c.unit !== "rsvp" ? (
                    <span className="tnum text-xs text-muted-foreground">{Math.round((p.progress / c.goal) * 100)} %</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
      <MedalReveal result={reveal} onClose={() => setReveal(null)} />
      <LevelUpDialog level={levelUp} onClose={() => setLevelUp(null)} />
    </div>
  );
}
