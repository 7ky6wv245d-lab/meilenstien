import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "motion/react";
import { Download, Share, X } from "lucide-react";
import { toast } from "sonner";
import { useInstall } from "@/lib/pwa";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const KEY = "ms-install-dismissed";

export function InstallButton({ className, variant = "outline" }: { className?: string; variant?: "outline" | "default" }) {
  const { t } = useTranslation();
  const { canPrompt, iosHint, standalone, prompt } = useInstall();
  const [hint, setHint] = useState(false);
  if (standalone) return null;
  return (
    <>
      <Button
        variant={variant}
        className={className}
        data-testid="install-app-button"
        onClick={async () => {
          if (canPrompt) {
            if (await prompt()) toast.success(t("install.done"));
          } else setHint(true);
        }}
      >
        <Download className="size-4" /> {t("install.button")}
      </Button>
      <Dialog open={hint} onOpenChange={setHint}>
        <DialogContent className="max-w-sm bg-surface" data-testid="install-hint-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{t("install.title")}</DialogTitle>
            <DialogDescription>{t("install.text")}</DialogDescription>
          </DialogHeader>
          <p className="flex items-start gap-2 text-sm"><Share className="mt-0.5 size-4 shrink-0 text-copper" />{iosHint ? t("install.ios") : t("install.ios").replace("iPhone", "Android / Chrome")}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Mobile-only bottom banner, above the tab bar, until installed or dismissed.
export function InstallBanner() {
  const { t } = useTranslation();
  const { canPrompt, iosHint, standalone } = useInstall();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(KEY) === "1");
  const show = !standalone && !dismissed && (canPrompt || iosHint);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="fixed inset-x-3 bottom-[76px] z-40 flex items-center gap-3 rounded-xl border border-copper/40 bg-surface/95 p-3 shadow-[0_12px_32px_rgba(60,50,30,0.2)] backdrop-blur md:hidden"
          data-testid="install-banner"
        >
          <img src="/icon-192.png" alt="" className="size-10 rounded-lg" />
          <p className="flex-1 text-xs leading-snug">{t("install.text")}</p>
          <InstallButton variant="default" className="h-8 shrink-0 px-3 text-xs" />
          <button
            onClick={() => {
              localStorage.setItem(KEY, "1");
              setDismissed(true);
            }}
            className="text-muted-foreground"
            aria-label={t("install.later")}
            data-testid="install-banner-dismiss"
          >
            <X className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
