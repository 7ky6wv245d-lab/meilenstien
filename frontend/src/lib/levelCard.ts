import i18n from "@/i18n";
import type { Me } from "./types";
import { fmtNum } from "./format";
import { crestSvg } from "@/components/Crest";

export type CardStyle = "dawn" | "forest" | "spree";

interface Palette {
  bg: string[]; sun: string; sunY: number; lines: string; frame: string; brand: string; label: string;
  title: string; name: string; stats: string; footer: string; medal: string; medalStroke: string;
}

export const PALETTES: Record<CardStyle, Palette> = {
  dawn: { bg: ["#f6f1e7", "#e7ecdf", "#cfdcc9"], sun: "rgba(241,213,138,0.55)", sunY: 420, lines: "rgba(45,106,79,0.14)", frame: "rgba(181,121,74,0.55)",
    brand: "#2d6a4f", label: "#b5794a", title: "#1f2b25", name: "#2d6a4f", stats: "#4a5a50", footer: "#5f6f63", medal: "#b5794a", medalStroke: "#f6f1e7" },
  forest: { bg: ["#0f1f18", "#1b3a2b", "#24503a"], sun: "rgba(230,193,106,0.32)", sunY: 520, lines: "rgba(183,228,199,0.12)", frame: "rgba(230,193,106,0.6)",
    brand: "#b7e4c7", label: "#e6c16a", title: "#f3f4f1", name: "#b7e4c7", stats: "#a3b18a", footer: "#a3b18a", medal: "#c9963f", medalStroke: "#0f1f18" },
  spree: { bg: ["#f0b27a", "#c97a5a", "#3b5566", "#13242e"], sun: "rgba(255,214,150,0.65)", sunY: 300, lines: "rgba(255,222,180,0.16)", frame: "rgba(255,214,150,0.6)",
    brand: "#fff1dc", label: "#ffd696", title: "#fff8ee", name: "#ffd9a8", stats: "#d9e2e5", footer: "#c9d6db", medal: "#d9a066", medalStroke: "#13242e" },
};

const W = 1080;
const H = 1920;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function ringStops(level: number): string[] {
  if (level >= 9) return ["#d4a373", "#52b788", "#9fb8ad", "#e6c16a"];
  if (level >= 7) return ["#e6c16a", "#fff1c2", "#b8862f"];
  if (level >= 5) return ["#cfd6d2", "#ffffff", "#8f9994"];
  if (level >= 3) return ["#d4a373", "#8a5a35"];
  return ["#a08060", "#6a5440"];
}

interface Assets {
  avatar: HTMLImageElement;
  crest: HTMLImageElement | null;
}

async function prepare(me: Me): Promise<Assets> {
  await Promise.all([
    document.fonts.load('italic 600 96px "Playfair Display Variable"'),
    document.fonts.load('600 64px "Playfair Display Variable"'),
    document.fonts.load('500 36px "Instrument Sans Variable"'),
  ]).catch(() => undefined);
  const avatar = await loadImage(me.avatar);
  const crest = me.champion
    ? await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(crestSvg(150))).catch(() => null)
    : null;
  return { avatar, crest };
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

// Fireflies: fixed seeds so every frame (and the still image) is deterministic.
const FLIES = Array.from({ length: 22 }, (_, i) => ({
  x: ((i * 397) % 1000) / 1000, y: 0.45 + ((i * 211) % 500) / 1000, sp: 0.4 + ((i * 37) % 10) / 12, ph: i * 1.7, r: 3 + (i % 3) * 1.5,
}));

// Paints one frame of the story card in 1080×1920 space. ts = seconds into the animation, null = still image.
function paint(g: CanvasRenderingContext2D, me: Me, level: number, style: CardStyle, A: Assets, ts: number | null) {
  const P = PALETTES[style];
  const t = i18n.t.bind(i18n);
  const anim = ts !== null;
  const s = ts ?? 99;
  const rise = anim ? ease(s / 2.6) : 1;
  const breath = anim ? Math.sin(s * 1.6) : 0;
  const reveal = anim ? ease((s - 0.9) / 1.2) : 1;

  // calm linen → sage sky
  const bg = g.createLinearGradient(0, 0, 0, H);
  P.bg.forEach((c, i) => bg.addColorStop(i / (P.bg.length - 1), c));
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // soft sun
  const sunY = P.sunY + (1 - rise) * 1100;
  const sunR = 520 * (1 + 0.06 * breath);
  const sun = g.createRadialGradient(W * 0.72, sunY, 20, W * 0.72, sunY, sunR);
  sun.addColorStop(0, P.sun);
  sun.addColorStop(1, P.sun.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);

  // topographic lines
  g.strokeStyle = P.lines;
  g.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    const y = 1260 + i * 44;
    g.moveTo(0, y);
    g.bezierCurveTo(260, y - 90 + i * 4, 620, y + 110 - i * 5, W, y - 30);
    g.stroke();
  }

  // fireflies
  for (const f of FLIES) {
    const drift = anim ? s * f.sp : f.ph;
    const x = f.x * W + Math.sin(drift * 1.3 + f.ph) * 60;
    const y = f.y * H - ((anim ? s * 40 * f.sp : 0) % 260) + Math.cos(drift + f.ph) * 30;
    const a = anim ? 0.35 + 0.65 * Math.abs(Math.sin(s * 2 * f.sp + f.ph)) : 0.7;
    const glow = g.createRadialGradient(x, y, 0, x, y, f.r * 6);
    glow.addColorStop(0, `rgba(255,231,168,${a})`);
    glow.addColorStop(1, "rgba(255,231,168,0)");
    g.fillStyle = glow;
    g.fillRect(x - f.r * 6, y - f.r * 6, f.r * 12, f.r * 12);
  }

  // frame
  g.strokeStyle = P.frame;
  g.lineWidth = 3;
  g.strokeRect(56, 56, W - 112, H - 112);
  g.strokeStyle = P.frame;
  g.globalAlpha = 0.45;
  g.lineWidth = 1.5;
  g.strokeRect(74, 74, W - 148, H - 148);
  g.globalAlpha = 1;

  g.textAlign = "center";
  g.fillStyle = P.brand;
  g.font = '500 30px "Instrument Sans Variable", sans-serif';
  g.fillText("M E I L E N S T E I N", W / 2, 190);

  // avatar with evolving ring
  const cx = W / 2;
  const cy = 640;
  const r = 250;
  const stops = ringStops(level);
  const ring = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  stops.forEach((s, i) => ring.addColorStop(i / Math.max(1, stops.length - 1), s));
  g.save();
  g.shadowColor = "rgba(181,121,74,0.45)";
  g.shadowBlur = 60 + 25 * breath;
  g.beginPath();
  g.arc(cx, cy, r + 22, 0, Math.PI * 2);
  g.fillStyle = ring;
  g.fill();
  g.restore();
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  g.drawImage(A.avatar, cx - r, cy - r, r * 2, r * 2);
  g.restore();

  // level medallion
  g.beginPath();
  g.arc(cx + r * 0.72, cy + r * 0.72, 78, 0, Math.PI * 2);
  g.fillStyle = P.medal;
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = P.medalStroke;
  g.stroke();
  g.fillStyle = "#fbf8f2";
  g.font = '600 80px "Playfair Display Variable", serif';
  g.fillText(String(level), cx + r * 0.72, cy + r * 0.72 + 28);

  g.globalAlpha = reveal;
  if (me.champion) {
    const crest = A.crest;
    if (crest) {
      g.save();
      g.shadowColor = "rgba(241,213,138,0.8)";
      g.shadowBlur = 40;
      g.drawImage(crest, cx - r * 0.95, cy - r * 1.05, 150, 172);
      g.restore();
    }
  }

  g.fillStyle = P.label;
  g.font = '600 34px "Instrument Sans Variable", sans-serif';
  g.fillText(t("card.level", { n: level }).split("").join(" "), W / 2, 1010);

  g.fillStyle = P.title;
  g.font = 'italic 600 104px "Playfair Display Variable", serif';
  g.fillText(t(`levels.${level}`), W / 2, 1130);

  g.fillStyle = P.name;
  let size = 58;
  g.font = `italic 500 ${size}px "Playfair Display Variable", serif`;
  while (g.measureText(me.game_name).width > W - 220 && size > 34) {
    size -= 2;
    g.font = `italic 500 ${size}px "Playfair Display Variable", serif`;
  }
  g.fillText(me.game_name, W / 2, 1230);

  const ch = me.character;
  const stats = [t("card.xp", { n: fmtNum(ch.xp) }), t("card.badges", { n: ch.badges.length }), t("card.districts", { n: ch.districts.length })];
  g.font = '500 34px "Instrument Sans Variable", sans-serif';
  g.fillStyle = P.stats;
  if (me.champion) stats.push(t("champion.wears", { d: me.champion }));
  g.fillText(stats.slice(0, 3).join("   ·   "), W / 2, 1330);
  if (me.champion) {
    g.fillStyle = P.label;
    g.fillText(stats[3], W / 2, 1390);
  }

  g.fillStyle = P.title;
  g.font = 'italic 500 44px "Playfair Display Variable", serif';
  g.fillText(`„${t("landing.title1")} ${t("landing.title2")}“`, W / 2, 1690);
  g.fillStyle = P.footer;
  g.font = '500 28px "Instrument Sans Variable", sans-serif';
  g.fillText(t("card.footer"), W / 2, 1760);

  g.globalAlpha = 1;
}

function canvas(scale: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  return { c, g };
}

export async function drawLevelCard(me: Me, level: number, style: CardStyle = "dawn"): Promise<Blob> {
  const A = await prepare(me);
  const { c, g } = canvas(1);
  paint(g, me, level, style, A, null);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
}

export const VIDEO_SECONDS = 6;

// Live looping preview on a visible canvas; returns a stop function.
export async function animateLevelCard(target: HTMLCanvasElement, me: Me, level: number, style: CardStyle): Promise<() => void> {
  const A = await prepare(me);
  const scale = target.width / W;
  const g = target.getContext("2d")!;
  let raf = 0;
  const start = performance.now();
  const loop = (now: number) => {
    g.setTransform(scale, 0, 0, scale, 0, 0);
    paint(g, me, level, style, A, ((now - start) / 1000) % VIDEO_SECONDS);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}

export function videoMime(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  return ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

// Records the animation (real time, VIDEO_SECONDS) at 720×1280 into an MP4 (or WebM where MP4 isn't supported).
export async function recordLevelCardVideo(me: Me, level: number, style: CardStyle, onProgress?: (p: number) => void): Promise<{ blob: Blob; ext: string }> {
  const mime = videoMime();
  if (!mime) throw new Error("no-recorder");
  const A = await prepare(me);
  const { c, g } = canvas(720 / W);
  paint(g, me, level, style, A, 0);
  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((res) => (rec.onstop = () => res()));
  rec.start(250);
  const start = performance.now();
  await new Promise<void>((res) => {
    const loop = (now: number) => {
      const sec = (now - start) / 1000;
      paint(g, me, level, style, A, Math.min(sec, VIDEO_SECONDS));
      onProgress?.(clamp(sec / VIDEO_SECONDS));
      if (sec < VIDEO_SECONDS) requestAnimationFrame(loop);
      else res();
    };
    requestAnimationFrame(loop);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.includes("mp4") ? "mp4" : "webm" };
}
