import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download, Film, ImageIcon } from "lucide-react";
import { useMe } from "@/lib/hooks";
import { animateLevelCard, drawLevelCard, PALETTES, recordLevelCardVideo, videoMime, type CardStyle } from "@/lib/levelCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Mode = "still" | "animated";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Story card (1080×1920): still PNG or a 6-second looping video with a rising sun and fireflies.
export default function LevelCardButton({ level, className, variant = "outline" }: { level?: number; className?: string; variant?: "outline" | "default" }) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [style, setStyle] = useState<CardStyle>("dawn");
  const [mode, setMode] = useState<Mode>(() => (videoMime() ? "animated" : "still"));
  const [progress, setProgress] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lvl = level ?? me?.character.level ?? 1;
  const canVideo = typeof window !== "undefined" && !!videoMime();

  useEffect(() => {
    if (!open || !me || mode !== "still") return;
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
  }, [open, me, lvl, style, mode, t]);

  useEffect(() => {
    if (!open || !me || mode !== "animated") return;
    let stop: (() => void) | null = null;
    let alive = true;
    const id = requestAnimationFrame(() => {
      if (!canvasRef.current) return;
      void animateLevelCard(canvasRef.current, me, lvl, style).then((s) => (alive ? (stop = s) : s()));
    });
    return () => {
      alive = false;
      cancelAnimationFrame(id);
      stop?.();
    };
  }, [open, me, lvl, style, mode]);

  if (!me) return null;

  const record = async () => {
    setProgress(0);
    try {
      const { blob, ext } = await recordLevelCardVideo(me, lvl, style, setProgress);
      save(blob, `meilenstein-stufe-${lvl}-${style}.${ext}`);
      toast.success(ext === "mp4" ? t("card.saved") : t("card.webm"));
    } catch {
      toast.error(t("card.noVideo"));
    } finally {
      setProgress(null);
    }
  };

  return (
    <>
      <Button variant={variant} className={cn("gap-2", className)} onClick={() => setOpen(true)} data-testid="level-card-button">
        <ImageIcon className="size-4" /> {t("card.button")}
      </Button>
      <Dialog open={open} onOpenChange={(o) => progress === null && setOpen(o)}>
        <DialogContent className="max-h-[94dvh] max-w-sm overflow-y-auto bg-surface" data-testid="level-card-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{t("card.title")}</DialogTitle>
            <DialogDescription>{mode === "animated" ? t("card.videoHint") : t("card.text")}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center gap-1 rounded-full border border-border p-1 text-xs" data-testid="card-mode-toggle">
            {(["animated", "still"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                disabled={progress !== null || (m === "animated" && !canVideo)}
                onClick={() => setMode(m)}
                data-testid={`card-mode-${m}`}
                className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 transition-colors duration-200 disabled:opacity-40", mode === m ? "bg-copper text-background" : "text-muted-foreground hover:text-foreground")}
              >
                {m === "animated" ? <Film className="size-3.5" /> : <ImageIcon className="size-3.5" />} {t(`card.${m}`)}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-3" data-testid="card-style-picker">
            <span className="text-xs text-muted-foreground">{t("cardStyle.label")}</span>
            {(Object.keys(PALETTES) as CardStyle[]).map((k) => (
              <button
                key={k}
                type="button"
                disabled={progress !== null}
                onClick={() => setStyle(k)}
                data-testid={`card-style-${k}`}
                className={cn("flex flex-col items-center gap-1 text-[10px] transition-transform duration-200 hover:-translate-y-0.5", style === k ? "text-foreground" : "text-muted-foreground")}
              >
                <span className={cn("size-8 rounded-full border-2", style === k ? "border-copper" : "border-transparent")} style={{ background: `linear-gradient(160deg, ${PALETTES[k].bg.join(", ")})` }} />
                {t(`cardStyle.${k}`)}
              </button>
            ))}
          </div>
          <div className="mx-auto aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-lg border border-border bg-surface-2 shadow-[0_12px_32px_rgba(0,0,0,0.25)]">
            {mode === "animated" ? (
              <canvas ref={canvasRef} width={360} height={640} className="size-full" data-testid="level-card-animated-preview" />
            ) : url ? (
              <img src={url} alt="" className="size-full object-cover" data-testid="level-card-preview" />
            ) : (
              <div className="flex size-full items-center justify-center text-xs text-muted-foreground">{t("card.making")}</div>
            )}
          </div>
          {mode === "animated" ? (
            <Button onClick={() => void record()} disabled={progress !== null} className="relative h-10 gap-2 overflow-hidden" data-testid="level-card-record">
              {progress !== null && <span className="absolute inset-y-0 left-0 bg-white/15" style={{ width: `${progress * 100}%` }} />}
              <Film className="size-4" /> {progress !== null ? t("card.recording", { p: Math.round(progress * 100) }) : t("card.record")}
            </Button>
          ) : (
            <a
              href={url ?? undefined}
              download={`meilenstein-stufe-${lvl}-${style}.png`}
              aria-disabled={!url}
              className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity", !url && "pointer-events-none opacity-50")}
              data-testid="level-card-download"
            >
              <Download className="size-4" /> {t("card.download")}
            </a>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
