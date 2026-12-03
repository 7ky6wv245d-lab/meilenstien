import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Copy, Download, ExternalLink, Lock, Ticket } from "lucide-react";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import type { Certificate, Challenge, Participation, Promo, PromoIn, Voucher } from "@/lib/types";
import { useMe } from "@/lib/hooks";
import { fmtDate, MEDAL, title } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CertificateArt from "@/components/CertificateArt";

function copy(text: string, msg: string) {
  void navigator.clipboard?.writeText(text).then(() => toast.success(msg)).catch(() => undefined);
}

function VoucherCard({ v }: { v: Voucher }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [shown, setShown] = useState(false);
  const redeem = useMutation({
    mutationFn: () => apiPost<Voucher>(`/vouchers/${v.id}/redeem`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["vouchers"] }),
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return (
    <div className={`relative overflow-hidden rounded-lg border border-dashed p-5 ${v.redeemed ? "border-border opacity-55" : "border-copper/50 bg-surface"}`} data-testid={`voucher-${v.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-serif text-xl">{v.partner}</p>
          <p className="text-sm text-muted-foreground">{v.discount_label}</p>
        </div>
        <Ticket className="size-5 text-copper" />
      </div>
      <div className="mt-4 flex items-center gap-2">
        {shown ? (
          <button onClick={() => copy(v.code, t("common.copied"))} className="tnum flex items-center gap-2 rounded-md bg-surface-2 px-3 py-2 font-mono text-sm tracking-wider" data-testid={`voucher-code-${v.id}`}>
            {v.code} <Copy className="size-3.5" />
          </button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setShown(true)} data-testid={`voucher-reveal-${v.id}`}>{t("atelier.reveal")}</Button>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t("atelier.singleUse")}</span>
        {v.redeemed ? (
          <span data-testid={`voucher-redeemed-${v.id}`}>{t("atelier.redeemed")}</span>
        ) : (
          <button className="underline-offset-4 hover:text-foreground hover:underline" onClick={() => redeem.mutate()} disabled={redeem.isPending} data-testid={`voucher-redeem-${v.id}`}>
            {t("atelier.redeem")}
          </button>
        )}
      </div>
    </div>
  );
}

function PromoForm() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [f, setF] = useState<PromoIn>({ code: "", partner: "", description: "" });
  const m = useMutation({
    mutationFn: () => apiPost<Promo>("/promos", f),
    onSuccess: () => {
      toast.success(t("atelier.promoShared"));
      setF({ code: "", partner: "", description: "" });
      void qc.invalidateQueries({ queryKey: ["promos"] });
    },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return (
    <form className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); m.mutate(); }} data-testid="promo-form">
      <div className="space-y-1.5"><Label>{t("atelier.fCode")}</Label><Input required minLength={2} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} data-testid="promo-code-input" /></div>
      <div className="space-y-1.5"><Label>{t("atelier.fPartner")}</Label><Input required minLength={2} value={f.partner} onChange={(e) => setF({ ...f, partner: e.target.value })} data-testid="promo-partner-input" /></div>
      <div className="space-y-1.5"><Label>{t("atelier.fDesc")}</Label><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} data-testid="promo-description-input" /></div>
      <Button type="submit" variant="outline" className="sm:col-span-3 sm:justify-self-start" disabled={m.isPending} data-testid="promo-submit">{t("atelier.sharePromo")}</Button>
    </form>
  );
}

export default function Atelier() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const certs = useQuery({ queryKey: ["certificates"], queryFn: () => apiGet<Certificate[]>("/certificates") });
  const vouchers = useQuery({ queryKey: ["vouchers"], queryFn: () => apiGet<Voucher[]>("/vouchers/mine") });
  const promos = useQuery({ queryKey: ["promos"], queryFn: () => apiGet<Promo[]>("/promos") });
  const parts = useQuery({ queryKey: ["my-parts"], queryFn: () => apiGet<Participation[]>("/me/participations") });
  const open = useQuery({ queryKey: ["challenges", "all"], queryFn: () => apiGet<Challenge[]>("/challenges") });
  const props = useQuery({ queryKey: ["proposals"], queryFn: () => apiGet<Challenge[]>("/proposals") });
  const byId = new Map([...(open.data ?? []), ...(props.data ?? [])].map((c) => [c.id, c]));
  const active = (parts.data ?? []).filter((p) => !p.completed && byId.has(p.challenge_id));

  return (
    <div className="mx-auto max-w-[1280px] px-5 pt-14 md:px-8">
      <div className="flex flex-col gap-8 md:flex-row md:items-center">
        {me && (
          <motion.img initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} src={me.avatar} alt="" className="size-28 rounded-full object-cover ring-2 ring-copper/60 shadow-[0_12px_32px_rgba(0,0,0,0.6)]" data-testid="atelier-avatar" />
        )}
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-copper">{t("atelier.persona")}</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold italic md:text-5xl" data-testid="atelier-game-name">{me?.game_name ?? "…"}</h1>
          <p className="tnum mt-3 text-sm text-muted-foreground" data-testid="atelier-counts">
            {t("atelier.joined")}: {me?.joined_count ?? 0} · {t("atelier.completed")}: {me?.completed_count ?? 0}
          </p>
        </div>
      </div>

      {/* Active chapters */}
      <section className="mt-14" data-testid="atelier-chapters">
        <h2 className="mb-4 font-serif text-2xl">{t("atelier.myChallenges")}</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("atelier.noChallenges")} <Link to="/challenges" className="text-copper underline-offset-4 hover:underline" data-testid="atelier-to-challenges">{t("landing.ctaSignedIn")}</Link></p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {active.map((p) => {
              const c = byId.get(p.challenge_id)!;
              const pct = c.unit === "rsvp" ? 0 : Math.min(100, (p.progress / c.goal) * 100);
              return (
                <li key={p.id}>
                  <Link to={`/challenges/${c.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface" data-testid={`chapter-${c.id}`}>
                    <span className="flex-1 truncate">{title(c)}</span>
                    {c.unit !== "rsvp" && (
                      <span className="hidden h-1.5 w-40 overflow-hidden rounded-full bg-surface-2 sm:block"><span className="block h-full bg-copper" style={{ width: `${pct}%` }} /></span>
                    )}
                    <span className="tnum text-xs text-muted-foreground">{c.unit === "rsvp" ? fmtDate(c.start_date) : `${Math.round(pct)} %`}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Certificates */}
      <section className="mt-16" data-testid="atelier-certificates">
        <h2 className="mb-6 font-serif text-2xl">{t("atelier.certificates")}</h2>
        {(certs.data ?? []).length === 0 && !certs.isPending && <p className="text-sm text-muted-foreground">{t("atelier.noCerts")}</p>}
        <div className="grid gap-8 md:grid-cols-2">
          {(certs.data ?? []).map((c) => (
            <div key={c.id} className="space-y-3">
              <CertificateArt cert={c} />
              <div className="flex flex-wrap gap-2">
                <a href={`/api/certificates/${c.id}/pdf`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-copper hover:text-copper" data-testid={`cert-download-${c.id}`}>
                  <Download className="size-3.5" /> {t("atelier.download")}
                </a>
                <Link to={`/certificate/${c.id}`} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-copper hover:text-copper" data-testid={`cert-open-${c.id}`}>
                  <ExternalLink className="size-3.5" /> {t("atelier.open")}
                </Link>
                <button onClick={() => copy(`${window.location.origin}/certificate/${c.id}`, t("common.copied"))} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:border-copper hover:text-copper" data-testid={`cert-share-${c.id}`}>
                  <Copy className="size-3.5" /> {t("atelier.share")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Vouchers */}
      <section className="mt-16" data-testid="atelier-vouchers">
        <h2 className="mb-6 font-serif text-2xl">{t("atelier.vouchers")}</h2>
        {(vouchers.data ?? []).length === 0 && !vouchers.isPending && <p className="text-sm text-muted-foreground">{t("atelier.noVouchers")}</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(vouchers.data ?? []).map((v) => <VoucherCard key={v.id} v={v} />)}
        </div>
      </section>

      {/* Medals (gated) */}
      <section className="mt-16 grid items-center gap-6 rounded-xl border border-border bg-surface p-6 md:grid-cols-[160px_1fr]" data-testid="atelier-medals">
        <div className="relative size-36">
          <img src={MEDAL} alt="" className="size-full rounded-full object-cover opacity-40 grayscale" />
          <Lock className="absolute inset-0 m-auto size-8 text-copper" />
        </div>
        <div>
          <h2 className="font-serif text-2xl">{t("atelier.medals")} <span className="ml-2 rounded-full border border-copper/50 px-2 py-0.5 align-middle text-xs text-copper">{t("atelier.medalSoon")}</span></h2>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">{t("atelier.medalLocked")}</p>
        </div>
      </section>

      {/* Community promos */}
      <section className="mt-16" data-testid="atelier-promos">
        <h2 className="font-serif text-2xl">{t("atelier.promos")}</h2>
        <p className="mb-6 mt-1 text-sm text-muted-foreground">{t("atelier.promosText")}</p>
        <PromoForm />
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {(promos.data ?? []).map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-lg border border-border p-3" data-testid={`promo-${p.id}`}>
              <img src={p.avatar} alt="" className="size-8 rounded-full object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">{p.partner} <span className="text-muted-foreground">· {p.description}</span></p>
                <p className="truncate font-serif text-xs italic text-muted-foreground">{p.shared_by}</p>
              </div>
              <button onClick={() => copy(p.code, t("common.copied"))} className="flex items-center gap-1 rounded bg-surface-2 px-2 py-1 font-mono text-xs" data-testid={`promo-copy-${p.id}`}>
                {p.code} <Copy className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
