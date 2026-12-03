import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { apiGet, apiPost, errorMessage } from "@/lib/api";
import type { Challenge, ChallengeType, Participation, ProposalIn } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ChallengeCard from "@/components/ChallengeCard";
import ProposalCard from "@/components/ProposalCard";
import PinPicker from "@/components/PinPicker";
import { cn } from "@/lib/utils";
import PageHero from "@/components/PageHero";

const TYPES = ["all", "run", "cleanup", "steps"] as const;

function ProposeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [f, setF] = useState<ProposalIn>({ type: "cleanup", title: "", description: "", location: "Berlin", start_date: "", end_date: "", goal: 1, district: null, lat: null, lng: null });
  const set = <K extends keyof ProposalIn>(k: K, v: ProposalIn[K]) => setF((p) => ({ ...p, [k]: v }));
  const m = useMutation({
    mutationFn: () => apiPost<Challenge>("/proposals", { ...f, end_date: f.end_date || f.start_date }),
    onSuccess: () => {
      toast.success(t("challenges.proposed"));
      onOpenChange(false);
      setF({ type: "cleanup", title: "", description: "", location: "Berlin", start_date: "", end_date: "", goal: 1, district: null, lat: null, lng: null });
      void qc.invalidateQueries({ queryKey: ["proposals"] });
      void qc.invalidateQueries({ queryKey: ["my-parts"] });
    },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto bg-surface" data-testid="propose-dialog">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">{t("challenges.proposeTitle")}</DialogTitle>
          <DialogDescription>{t("challenges.proposeText")}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            m.mutate();
          }}
        >
          <div className="flex gap-2">
            {(["run", "cleanup", "steps"] as ChallengeType[]).map((ty) => (
              <button
                type="button"
                key={ty}
                onClick={() => set("type", ty)}
                data-testid={`propose-type-${ty}`}
                className={cn("rounded-full border px-3 py-1.5 text-xs transition-colors", f.type === ty ? "border-copper bg-copper/15 text-copper" : "border-border text-muted-foreground")}
              >
                {t(`types.${ty}`)}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label>{t("challenges.fTitle")}</Label>
            <Input required minLength={3} value={f.title} onChange={(e) => set("title", e.target.value)} data-testid="propose-title-input" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("challenges.fDesc")}</Label>
            <Textarea value={f.description} onChange={(e) => set("description", e.target.value)} data-testid="propose-description-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label>{t("challenges.fLocation")}</Label>
              <Input value={f.location} onChange={(e) => set("location", e.target.value)} data-testid="propose-location-input" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("challenges.fStart")}</Label>
              <Input type="date" required value={f.start_date} onChange={(e) => set("start_date", e.target.value)} data-testid="propose-start-input" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("challenges.fEnd")}</Label>
              <Input type="date" value={f.end_date} onChange={(e) => set("end_date", e.target.value)} data-testid="propose-end-input" />
            </div>
            <div className="col-span-2">
              <PinPicker testPrefix="propose" value={{ district: f.district, lat: f.lat, lng: f.lng }} onChange={(p) => setF((x) => ({ ...x, ...p }))} />
            </div>
            {f.type !== "cleanup" && (
              <div className="col-span-2 space-y-1.5">
                <Label>
                  {t("challenges.fGoal")} ({f.type === "run" ? "km" : t("units.steps")})
                </Label>
                <Input type="number" min={1} value={f.goal} onChange={(e) => set("goal", Number(e.target.value))} data-testid="propose-goal-input" />
              </div>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={m.isPending} data-testid="propose-submit-button">
            {t("challenges.propose")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Challenges() {
  const { t } = useTranslation();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [type, setType] = useState<(typeof TYPES)[number]>("all");
  const [proposeOpen, setProposeOpen] = useState(false);

  const challenges = useQuery({
    queryKey: ["challenges", type],
    queryFn: () => apiGet<Challenge[]>(type === "all" ? "/challenges" : `/challenges?type=${type}`),
  });
  const proposals = useQuery({ queryKey: ["proposals"], queryFn: () => apiGet<Challenge[]>("/proposals") });
  const parts = useQuery({ queryKey: ["my-parts"], queryFn: () => apiGet<Participation[]>("/me/participations"), enabled: !!isSignedIn });
  const joined = new Set((parts.data ?? []).map((p) => p.challenge_id));
  const list = challenges.isError ? [] : (challenges.data ?? []);
  const props = proposals.isError ? [] : (proposals.data ?? []);

  return (
    <>
    <PageHero>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-serif text-4xl font-semibold md:text-5xl" data-testid="challenges-title">
            {t("challenges.title")}
          </h1>
          <p className="mt-3 max-w-lg text-muted-foreground">{t("challenges.subtitle")}</p>
        </div>
        <Button
          variant="outline"
          className="gap-2 self-start rounded-full md:self-auto"
          onClick={() => (isSignedIn ? setProposeOpen(true) : navigate("/sign-in"))}
          data-testid="propose-open-button"
        >
          <Plus className="size-4" /> {t("challenges.propose")}
        </Button>
      </div>
    </PageHero>
    <div className="mx-auto max-w-[1280px] px-5 md:px-8">
      <Tabs defaultValue="official" className="mt-2">
        <TabsList variant="line">
          <TabsTrigger value="official" data-testid="tab-official">{t("challenges.tabOfficial")}</TabsTrigger>
          <TabsTrigger value="proposals" data-testid="tab-proposals">
            {t("challenges.tabProposals")} <span className="tnum ml-1 text-muted-foreground">{props.length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="official" className="mt-6">
          <div className="mb-6 flex gap-2 overflow-x-auto">
            {TYPES.map((ty) => (
              <button
                key={ty}
                onClick={() => setType(ty)}
                data-testid={`filter-${ty}`}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors duration-200",
                  type === ty ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`types.${ty}`)}
              </button>
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="challenge-grid">
            {list.map((c) => (
              <ChallengeCard key={c.id} c={c} joined={joined.has(c.id)} />
            ))}
            {challenges.isPending && [0, 1, 2].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-surface" />)}
          </div>
          {!challenges.isPending && list.length === 0 && <p className="py-16 text-center text-muted-foreground">{challenges.isError ? t("common.offline") : t("challenges.empty")}</p>}
        </TabsContent>
        <TabsContent value="proposals" className="mt-6">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {props.map((p) => (
              <ProposalCard key={p.id} p={p} supported={joined.has(p.id)} />
            ))}
          </div>
          {!proposals.isPending && props.length === 0 && <p className="py-16 text-center text-muted-foreground">{t("challenges.proposalsEmpty")}</p>}
        </TabsContent>
      </Tabs>
      <ProposeDialog open={proposeOpen} onOpenChange={setProposeOpen} />
    </div>
    </>
  );
}
