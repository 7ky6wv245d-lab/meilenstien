import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download, ImageIcon } from "lucide-react";
import { useMe } from "@/lib/hooks";
import { drawLevelCard, PALETTES, type CardStyle } from "@/lib/levelCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Opens a preview of the story card (1080×1920) and downloads it as a PNG.
export default function LevelCardButton({ level, className, variant = "outline" }: { level?: number; className?: string; variant?: "outline" | "default" }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [style, setStyle] = useState<CardStyle>("dawn");
  const lvl = level ?? me?.character.level ?? 1;

  useEffect(() => {
    if (!open || !me) return;
    let alive = true;
    let made: string | null = null;
    drawLevelCard(me, lvl, style)
      .then((b) => {
        made = URL.createObjectURL(b);
        if (alive) setUrl(made);
      })
      .catch(() => toast.error(t("common.error")));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
      setUrl(null);
    };
  }, [open, me, lvl, style, t]);

  if (!me) return null;
  return (
    <>
      <Button variant={variant} className={cn("gap-2", className)} onClick={() => setOpen(true)} data-testid="level-card-button">
        <ImageIcon className="size-4" /> {t("card.button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] max-w-sm overflow-y-auto bg-surface" data-testid="level-card-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{t("card.title")}</DialogTitle>
            <DialogDescription>{t("card.text")}</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center gap-3" data-testid="card-style-picker">
            <span className="text-xs text-muted-foreground">{t("cardStyle.label")}</span>
            {(Object.keys(PALETTES) as CardStyle[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setStyle(k)}
                data-testid={`card-style-${k}`}
                className={cn("flex flex-col items-center gap-1 text-[10px] transition-transform duration-200 hover:-translate-y-0.5", style === k ? "text-foreground" : "text-muted-foreground")}
              >
                <span
                  className={cn("size-8 rounded-full border-2", style === k ? "border-copper" : "border-transparent")}
                  style={{ background: `linear-gradient(160deg, ${PALETTES[k].bg.join(", ")})` }}
                />
                {t(`cardStyle.${k}`)}
              </button>
            ))}
          </div>
          <div className="mx-auto aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-lg border border-border bg-surface-2 shadow-[0_12px_32px_rgba(60,50,30,0.18)]">
            {url ? <img src={url} alt="" className="size-full object-cover" data-testid="level-card-preview" /> : <div className="flex size-full items-center justify-center text-xs text-muted-foreground">{t("card.making")}</div>}
          </div>
          <a
            href={url ?? undefined}
            download={`meilenstein-stufe-${lvl}-${style}.png`}
            aria-disabled={!url}
            className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity", !url && "pointer-events-none opacity-50")}
            data-testid="level-card-download"
          >
            <Download className="size-4" /> {t("card.download")}
          </a>
        </DialogContent>
      </Dialog>
    </>
  );
}
