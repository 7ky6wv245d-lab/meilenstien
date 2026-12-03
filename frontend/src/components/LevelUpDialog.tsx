import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useMe } from "@/lib/hooks";
import LevelAvatar from "@/components/LevelAvatar";
import Burst from "@/components/Burst";
import LevelCardButton from "@/components/LevelCardButton";

export function LevelUpBanner({ level }: { level: number }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.4, type: "spring", stiffness: 200, damping: 14 }}
      className="flex w-full items-center gap-3 rounded-lg border border-copper/50 bg-copper/10 p-3 text-left"
      data-testid="level-up-banner"
    >
      {me && <LevelAvatar src={me.avatar} level={level} size={44} />}
      <div>
        <p className="font-serif text-lg text-copper">{t("character.levelUp", { n: level })}</p>
        <p className="text-xs text-muted-foreground">{t("character.levelUpSub", { name: t(`levels.${level}`) })}</p>
        <LevelCardButton level={level} className="mt-2 h-8 px-3 text-xs" />
      </div>
    </motion.div>
  );
}

export default function LevelUpDialog({ level, onClose }: { level: number | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  return (
    <Dialog open={!!level} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm overflow-hidden border-copper/40 bg-surface text-center" data-testid="level-up-dialog">
        {level && (
          <div className="relative flex flex-col items-center gap-4 py-6">
            <Burst />
            <motion.div initial={{ scale: 0.3, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 140, damping: 12 }}>
              {me && <LevelAvatar src={me.avatar} level={level} size={120} />}
            </motion.div>
            <DialogTitle className="font-serif text-3xl">{t("character.levelUp", { n: level })}</DialogTitle>
            <p className="text-sm text-muted-foreground">{t("character.levelUpSub", { name: t(`levels.${level}`) })}</p>
            <div className="flex gap-2">
              <LevelCardButton level={level} variant="default" />
              <Button variant="outline" onClick={onClose} data-testid="level-up-close">{t("reveal.close")}</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
