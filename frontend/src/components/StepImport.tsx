import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Apple, Smartphone, Upload } from "lucide-react";
import { apiUpload, errorMessage } from "@/lib/api";
import type { StepImportResult } from "@/lib/types";
import { fmtNum, title } from "@/lib/format";
import { buzz } from "@/lib/pwa";
import { Button } from "@/components/ui/button";
import LevelUpDialog from "@/components/LevelUpDialog";

export default function StepImport({ compact }: { compact?: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const ref = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<StepImportResult | null>(null);
  const [levelUp, setLevelUp] = useState<number | null>(null);

  const m = useMutation({
    mutationFn: (file: File) => {
      const f = new FormData();
      f.append("file", file);
      return apiUpload<StepImportResult>("/steps/import", f);
    },
    onSuccess: (r) => {
      setResult(r);
      buzz([20, 40, 20]);
      toast.success(t("steps.result", { days: r.days, steps: fmtNum(r.total_steps) }));
      if (r.level_up) setLevelUp(r.level_up);
      for (const k of ["challenge", "challenges", "my-parts", "me", "stats", "impact", "activity", "certificates", "vouchers"])
        void qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });

  return (
    <div className={compact ? "space-y-3" : "rounded-xl border border-border bg-surface p-5 md:p-6"} data-testid="step-import">
      {!compact && <h3 className="font-serif text-xl">{t("steps.title")}</h3>}
      <p className="text-sm text-muted-foreground">{t("steps.text")}</p>
      {!compact && (
        <ul className="space-y-2 text-xs text-muted-foreground">
          <li className="flex gap-2"><Apple className="mt-0.5 size-3.5 shrink-0" />{t("steps.ios")}</li>
          <li className="flex gap-2"><Smartphone className="mt-0.5 size-3.5 shrink-0" />{t("steps.android")}</li>
        </ul>
      )}
      <input
        ref={ref}
        type="file"
        accept=".zip,.xml,.csv,application/zip,text/xml,text/csv"
        className="hidden"
        data-testid="step-import-file-input"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) m.mutate(f);
          e.target.value = "";
        }}
      />
      <Button variant="outline" className="gap-2 rounded-full" disabled={m.isPending} onClick={() => ref.current?.click()} data-testid="step-import-button">
        <Upload className="size-4" /> {m.isPending ? t("steps.reading") : t("steps.button")}
      </Button>
      {result && (
        <div className="rounded-md border border-border bg-background/50 p-3 text-xs" data-testid="step-import-result">
          <p className="tnum">{t("steps.result", { days: result.days, steps: fmtNum(result.total_steps) })}</p>
          {result.credited.length === 0 && <p className="mt-1 text-muted-foreground">{t("steps.nothing")}</p>}
          {result.credited.map((c) => (
            <p key={c.challenge_id} className="mt-1 text-copper">
              {c.completed ? t("steps.completedOne", { c: title(c) }) : t("steps.credited", { n: fmtNum(c.added), c: title(c) })}
            </p>
          ))}
        </div>
      )}
      <LevelUpDialog level={levelUp} onClose={() => setLevelUp(null)} />
    </div>
  );
}
