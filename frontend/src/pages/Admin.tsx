import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost, errorMessage } from "@/lib/api";
import type { AdminOverview, Challenge, ChallengeIn, ChallengeStatus, ChallengeType, Post, UsersPage, Voucher, VoucherMintIn } from "@/lib/types";
import { fmtDate, title } from "@/lib/format";
import { useMe } from "@/lib/hooks";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import PinPicker from "@/components/PinPicker";
import PageHero from "@/components/PageHero";

const EMPTY: ChallengeIn = {
  type: "run", title_de: "", title_en: "", description_de: "", description_en: "", location: "Berlin",
  start_date: "", end_date: "", goal: 10, voucher_partner: null, cover_image: null, district: null, lat: null, lng: null, status: "open",
};

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    for (const k of ["admin", "challenges", "proposals", "stats", "posts"]) void qc.invalidateQueries({ queryKey: [k] });
  };
}

function CreateChallenge() {
  const { t } = useTranslation();
  const inv = useInvalidate();
  const [f, setF] = useState<ChallengeIn>(EMPTY);
  const set = <K extends keyof ChallengeIn>(k: K, v: ChallengeIn[K]) => setF((p) => ({ ...p, [k]: v }));
  const m = useMutation({
    mutationFn: () => apiPost<Challenge>("/admin/challenges", { ...f, end_date: f.end_date || f.start_date }),
    onSuccess: () => { toast.success(t("admin.created")); setF(EMPTY); inv(); },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return (
    <form className="grid gap-4 rounded-xl border border-border bg-surface p-5 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); m.mutate(); }} data-testid="admin-create-form">
      <h3 className="font-serif text-xl md:col-span-2">{t("admin.create")}</h3>
      <div className="flex gap-2 md:col-span-2">
        {(["run", "cleanup", "steps"] as ChallengeType[]).map((ty) => (
          <button type="button" key={ty} onClick={() => set("type", ty)} data-testid={`admin-type-${ty}`}
            className={cn("rounded-full border px-3 py-1.5 text-xs", f.type === ty ? "border-copper bg-copper/15 text-copper" : "border-border text-muted-foreground")}>
            {t(`types.${ty}`)}
          </button>
        ))}
      </div>
      <div className="space-y-1.5"><Label>{t("admin.titleDe")}</Label><Input required minLength={2} value={f.title_de} onChange={(e) => set("title_de", e.target.value)} data-testid="admin-title-de" /></div>
      <div className="space-y-1.5"><Label>{t("admin.titleEn")}</Label><Input required minLength={2} value={f.title_en} onChange={(e) => set("title_en", e.target.value)} data-testid="admin-title-en" /></div>
      <div className="space-y-1.5"><Label>{t("admin.descDe")}</Label><Textarea value={f.description_de} onChange={(e) => set("description_de", e.target.value)} data-testid="admin-desc-de" /></div>
      <div className="space-y-1.5"><Label>{t("admin.descEn")}</Label><Textarea value={f.description_en} onChange={(e) => set("description_en", e.target.value)} data-testid="admin-desc-en" /></div>
      <div className="space-y-1.5"><Label>{t("challenges.fLocation")}</Label><Input value={f.location} onChange={(e) => set("location", e.target.value)} data-testid="admin-location" /></div>
      {f.type !== "cleanup" && (
        <div className="space-y-1.5"><Label>{t("challenges.fGoal")} ({f.type === "run" ? "km" : t("units.steps")})</Label><Input type="number" min={1} value={f.goal} onChange={(e) => set("goal", Number(e.target.value))} data-testid="admin-goal" /></div>
      )}
      <div className="space-y-1.5"><Label>{t("challenges.fStart")}</Label><Input type="date" required value={f.start_date} onChange={(e) => set("start_date", e.target.value)} data-testid="admin-start" /></div>
      <div className="space-y-1.5"><Label>{t("challenges.fEnd")}</Label><Input type="date" value={f.end_date} onChange={(e) => set("end_date", e.target.value)} data-testid="admin-end" /></div>
      <div className="space-y-1.5"><Label>{t("admin.partner")}</Label><Input value={f.voucher_partner ?? ""} onChange={(e) => set("voucher_partner", e.target.value || null)} data-testid="admin-partner" /></div>
      <div className="space-y-1.5"><Label>{t("admin.cover")}</Label><Input value={f.cover_image ?? ""} onChange={(e) => set("cover_image", e.target.value || null)} data-testid="admin-cover" /></div>
      <div className="md:col-span-2">
        <PinPicker testPrefix="admin" value={{ district: f.district, lat: f.lat, lng: f.lng }} onChange={(p) => setF((x) => ({ ...x, ...p }))} />
      </div>
      <Button type="submit" className="md:col-span-2 md:justify-self-start" disabled={m.isPending} data-testid="admin-create-submit">{t("admin.create")}</Button>
    </form>
  );
}

function StatusButton({ c, to, label }: { c: Challenge; to: ChallengeStatus; label: string }) {
  const { t } = useTranslation();
  const inv = useInvalidate();
  const m = useMutation({
    mutationFn: () => apiPost<Challenge>(`/admin/challenges/${c.id}/status?status=${to}`),
    onSuccess: inv,
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return <Button size="sm" variant={to === "open" ? "default" : "outline"} disabled={m.isPending} onClick={() => m.mutate()} data-testid={`admin-status-${to}-${c.id}`}>{label}</Button>;
}

function ChallengeRow({ c }: { c: Challenge }) {
  const { t } = useTranslation();
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3" data-testid={`admin-challenge-${c.id}`}>
      <Badge variant="outline">{t(`types.${c.type}`)}</Badge>
      <span className="min-w-0 flex-1 truncate">{title(c)}{c.district && <span className="ml-2 text-xs text-muted-foreground">· {c.district}</span>}</span>
      <span className="tnum text-xs text-muted-foreground">{fmtDate(c.start_date)} · {c.participant_count} {t("common.participants")}</span>
      <Badge variant={c.status === "open" ? "default" : "secondary"}>{c.status}</Badge>
      {c.status === "open" ? <StatusButton c={c} to="archived" label={t("admin.archive")} /> : c.status !== "proposed" && <StatusButton c={c} to="open" label={t("admin.reopen")} />}
    </li>
  );
}

function Vouchers() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin", "vouchers"], queryFn: () => apiGet<Voucher[]>("/admin/vouchers") });
  const [f, setF] = useState({ partner: "", discount_label: "", codes: "", prefix: "", count: 0 });
  const m = useMutation({
    mutationFn: () => {
      const body: VoucherMintIn = { partner: f.partner, discount_label: f.discount_label, codes: f.codes.split("\n").map((s) => s.trim()).filter(Boolean), prefix: f.prefix, count: f.count };
      return apiPost<Voucher[]>("/admin/vouchers/mint", body);
    },
    onSuccess: (r) => { toast.success(t("admin.minted", { n: r.length })); setF({ partner: "", discount_label: "", codes: "", prefix: "", count: 0 }); void qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form className="space-y-3 rounded-xl border border-border bg-surface p-5" onSubmit={(e) => { e.preventDefault(); m.mutate(); }} data-testid="admin-mint-form">
        <h3 className="font-serif text-xl">{t("admin.mint")}</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label>{t("atelier.fPartner")}</Label><Input required minLength={2} value={f.partner} onChange={(e) => setF({ ...f, partner: e.target.value })} data-testid="mint-partner" /></div>
          <div className="space-y-1.5"><Label>{t("admin.discount")}</Label><Input value={f.discount_label} onChange={(e) => setF({ ...f, discount_label: e.target.value })} data-testid="mint-discount" /></div>
          <div className="space-y-1.5"><Label>{t("admin.prefix")}</Label><Input value={f.prefix} onChange={(e) => setF({ ...f, prefix: e.target.value })} data-testid="mint-prefix" /></div>
          <div className="space-y-1.5"><Label>{t("admin.count")}</Label><Input type="number" min={0} max={500} value={f.count} onChange={(e) => setF({ ...f, count: Number(e.target.value) })} data-testid="mint-count" /></div>
        </div>
        <div className="space-y-1.5"><Label>{t("admin.codes")}</Label><Textarea value={f.codes} onChange={(e) => setF({ ...f, codes: e.target.value })} className="font-mono" data-testid="mint-codes" /></div>
        <Button type="submit" disabled={m.isPending} data-testid="mint-submit">{t("admin.mint")}</Button>
      </form>
      <ul className="max-h-[480px] divide-y divide-border overflow-auto rounded-xl border border-border" data-testid="admin-voucher-list">
        {(list.data ?? []).map((v) => (
          <li key={v.id} className="flex items-center gap-3 px-4 py-2 text-sm">
            <span className="font-mono text-xs">{v.code}</span>
            <span className="flex-1 truncate text-muted-foreground">{v.partner} · {v.discount_label}</span>
            <Badge variant={v.assigned_to ? "secondary" : "outline"}>{v.redeemed ? t("atelier.redeemed") : v.assigned_to ? t("admin.assigned") : t("admin.available")}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Moderation() {
  const { t } = useTranslation();
  const inv = useInvalidate();
  const q = useQuery({ queryKey: ["admin", "posts"], queryFn: () => apiGet<Post[]>("/admin/posts") });
  const m = useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) => apiPost<Post>(`/admin/posts/${id}/hide?hidden=${hidden}`),
    onSuccess: inv,
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  const list = q.data ?? [];
  if (!q.isPending && list.length === 0) return <p className="py-10 text-muted-foreground">{t("admin.noFlags")}</p>;
  return (
    <ul className="space-y-3" data-testid="admin-moderation-list">
      {list.map((p) => (
        <li key={p.id} className="flex flex-wrap items-start gap-4 rounded-lg border border-border p-4" data-testid={`mod-post-${p.id}`}>
          <img src={p.avatar} alt="" className="size-9 rounded-full object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-serif text-sm italic">{p.game_name}</p>
            <p className="mt-1 text-sm">{p.text}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("admin.flags")}: {p.flag_count}{p.hidden && " · hidden"}</p>
          </div>
          {p.hidden ? (
            <Button size="sm" variant="outline" onClick={() => m.mutate({ id: p.id, hidden: false })} data-testid={`mod-restore-${p.id}`}>{t("admin.restore")}</Button>
          ) : (
            <Button size="sm" variant="destructive" onClick={() => m.mutate({ id: p.id, hidden: true })} data-testid={`mod-hide-${p.id}`}>{t("admin.hide")}</Button>
          )}
        </li>
      ))}
    </ul>
  );
}

function Members() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "users"], queryFn: () => apiGet<UsersPage>("/users") });
  const m = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => apiPatch(`/users/${id}/role`, { role }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "users"] }),
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return (
    <ul className="divide-y divide-border rounded-xl border border-border" data-testid="admin-members-list">
      {(q.data?.users ?? []).map((u) => (
        <li key={u.user_id} className="flex items-center gap-3 px-4 py-2.5" data-testid={`admin-member-${u.user_id}`}>
          <img src={u.avatar} alt="" className="size-8 rounded-full object-cover" />
          <span className="flex-1 truncate font-serif text-sm italic">{u.game_name}</span>
          <select
            value={u.role}
            onChange={(e) => m.mutate({ id: u.user_id, role: e.target.value })}
            className="rounded-md border border-border bg-surface px-2 py-1 text-xs"
            data-testid={`admin-role-select-${u.user_id}`}
          >
            {(q.data?.roles ?? []).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </li>
      ))}
    </ul>
  );
}

export default function Admin() {
  const { t } = useTranslation();
  const { data: me, isPending } = useMe();
  const ok = me?.role === "admin";
  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: () => apiGet<AdminOverview>("/admin/overview"), enabled: ok });
  const all = useQuery({ queryKey: ["admin", "challenges"], queryFn: () => apiGet<Challenge[]>("/admin/challenges"), enabled: ok });

  if (isPending) return null;
  if (!ok) return <p className="mx-auto max-w-[1280px] px-8 py-24 text-muted-foreground" data-testid="admin-denied">{t("admin.denied")}</p>;

  const list = all.data ?? [];
  const proposals = list.filter((c) => c.status === "proposed");
  const o = overview.data;

  return (
    <>
    <PageHero>
      <h1 className="font-serif text-4xl font-semibold md:text-5xl" data-testid="admin-title">{t("admin.title")}</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">{t("admin.subtitle")}</p>
    </PageHero>
    <div className="mx-auto max-w-[1280px] px-5 md:px-8">
      <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4" data-testid="admin-overview">
        {([["pending", o?.pending_proposals], ["available", o?.vouchers_available], ["flags", o?.flagged_posts], ["members", o?.members]] as const).map(([k, v]) => (
          <div key={k} className="bg-surface p-5" data-testid={`admin-stat-${k}`}>
            <div className="tnum font-serif text-3xl">{v ?? "—"}</div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{t(`admin.${k}`)}</div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="challenges" className="mt-10">
        <TabsList variant="line" className="flex-wrap">
          {(["challenges", "proposals", "vouchers", "moderation", "members"] as const).map((k) => (
            <TabsTrigger key={k} value={k} data-testid={`admin-tab-${k}`}>{t(`admin.tabs.${k}`)}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="challenges" className="mt-6 space-y-8">
          <CreateChallenge />
          <ul className="divide-y divide-border rounded-xl border border-border">
            {list.filter((c) => c.status !== "proposed").map((c) => <ChallengeRow key={c.id} c={c} />)}
          </ul>
        </TabsContent>
        <TabsContent value="proposals" className="mt-6">
          {proposals.length === 0 && <p className="py-10 text-muted-foreground">{t("admin.noProposals")}</p>}
          <ul className="space-y-3">
            {proposals.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-4" data-testid={`admin-proposal-${c.id}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-lg">{title(c)}</p>
                  <p className="text-xs text-muted-foreground">{t(`types.${c.type}`)} · {c.location} · {fmtDate(c.start_date)} · {t("challenges.waitlist", { n: c.participant_count })}</p>
                </div>
                <StatusButton c={c} to="open" label={t("admin.approve")} />
                <StatusButton c={c} to="rejected" label={t("admin.reject")} />
              </li>
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="vouchers" className="mt-6"><Vouchers /></TabsContent>
        <TabsContent value="moderation" className="mt-6"><Moderation /></TabsContent>
        <TabsContent value="members" className="mt-6"><Members /></TabsContent>
      </Tabs>
    </div>
    </>
  );
}
