import { useAuth } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiPost, errorMessage } from "@/lib/api";
import type { Challenge, Participation } from "@/lib/types";
import { fmtDate, title } from "@/lib/format";

export default function ProposalCard({ p, supported }: { p: Challenge; supported: boolean }) {
  const { t } = useTranslation();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const support = useMutation({
    mutationFn: () => apiPost<Participation>(`/challenges/${p.id}/join`),
    onSuccess: () => {
      toast.success(t("challenges.joinedWaitlist"));
      void qc.invalidateQueries({ queryKey: ["proposals"] });
      void qc.invalidateQueries({ queryKey: ["challenges"] });
      void qc.invalidateQueries({ queryKey: ["my-parts"] });
    },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });
  const pct = Math.min(100, (p.participant_count / 10) * 100);
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4" data-testid={`proposal-card-${p.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{t(`types.${p.type}`)} · {p.location}</span>
          <h3 className="mt-1 font-serif text-lg font-semibold leading-snug">{title(p)}</h3>
        </div>
        <span className="tnum shrink-0 text-xs text-muted-foreground">{fmtDate(p.start_date)}</span>
      </div>
      {p.description_de && <p className="text-sm text-foreground/80">{p.description_de}</p>}
      <p className="text-xs text-muted-foreground">
        {t("challenges.proposedBy")} <span className="font-serif italic text-moss">{p.proposed_by}</span>
      </p>
      <div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-copper transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
        <p className="tnum mt-1.5 text-xs text-muted-foreground" data-testid={`proposal-count-${p.id}`}>
          {t("challenges.waitlist", { n: p.participant_count })}
        </p>
      </div>
      <Button
        variant={supported ? "outline" : "default"}
        disabled={supported || support.isPending}
        onClick={() => (isSignedIn ? support.mutate() : navigate("/sign-in"))}
        data-testid={`proposal-support-${p.id}`}
      >
        {supported ? t("challenges.supported") : t("challenges.support")}
      </Button>
    </div>
  );
}
