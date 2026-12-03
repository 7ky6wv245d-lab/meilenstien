import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { apiUpload } from "@/lib/api";
import type { CompletionResult, Post } from "@/lib/types";
import { MEDAL, title } from "@/lib/format";
import { cn } from "@/lib/utils";
import Burst from "@/components/Burst";
import { LevelUpBanner } from "@/components/LevelUpDialog";

export default function MedalReveal({ result, onClose }: { result: CompletionResult | null; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [shared, setShared] = useState(false);
  const cert = result?.certificate ?? null;

  const share = useMutation({
    mutationFn: () => {
      const f = new FormData();
      f.append("kind", "milestone");
      f.append("certificate_id", cert!.id);
      f.append("text", `${title({ title_de: cert!.challenge_title_de, title_en: cert!.challenge_title_en })} — ${t("reveal.title")}.`);
      return apiUpload<Post>("/posts", f);
    },
    onSuccess: () => {
      setShared(true);
      toast.success(t("reveal.shared"));
      void qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: () => toast.error(t("common.error")),
  });

  return (
    <Dialog open={!!cert} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md overflow-hidden border-copper/40 bg-surface p-0" data-testid="medal-reveal-dialog">
        <AnimatePresence>
          {cert && (
            <div className="relative flex flex-col items-center px-6 pb-6 pt-10 text-center">
              <Burst count={34} />
              <motion.div
                initial={{ rotateY: 180, scale: 0.4, opacity: 0 }}
                animate={{ rotateY: 0, scale: 1, opacity: 1 }}
                transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
                style={{ perspective: 800 }}
              >
                <div className="absolute inset-0 -z-10 animate-shine rounded-full bg-copper/30 blur-2xl" />
                <img src={MEDAL} alt="" className="size-36 rounded-full object-cover ring-2 ring-copper/70" />
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                <DialogTitle className="mt-6 font-serif text-3xl font-semibold">{t("reveal.title")}</DialogTitle>
                <p className="mt-2 text-sm text-muted-foreground">{t("reveal.sub")}</p>
                <p className="mt-3 font-serif text-lg italic text-copper">
                  {title({ title_de: cert.challenge_title_de, title_en: cert.challenge_title_en })}
                </p>
              </motion.div>
              {result?.level_up && <div className="mt-5 w-full"><LevelUpBanner level={result.level_up} /></div>}
              {result?.voucher && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.9 }}
                  className="mt-5 w-full rounded-lg border border-dashed border-copper/50 bg-background/60 p-3 text-left"
                >
                  <p className="text-xs text-muted-foreground">{t("reveal.voucher")}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="tnum font-mono text-sm text-copper" data-testid="reveal-voucher-code">
                      {result.voucher.code}
                    </span>
                    <button
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => {
                        void navigator.clipboard?.writeText(result.voucher!.code);
                        toast.success(t("common.copied"));
                      }}
                      data-testid="reveal-voucher-copy"
                    >
                      <Copy className="size-4" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {result.voucher.partner} · {result.voucher.discount_label}
                  </p>
                </motion.div>
              )}
              <div className="mt-6 flex w-full flex-col gap-2">
                <Button onClick={() => share.mutate()} disabled={shared || share.isPending} data-testid="reveal-share-button">
                  {t("reveal.share")}
                </Button>
                <Link
                  to={`/certificate/${cert.id}`}
                  className={cn(buttonVariants({ variant: "outline" }))}
                  onClick={onClose}
                  data-testid="reveal-view-certificate"
                >
                  {t("reveal.view")}
                </Link>
              </div>
            </div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
