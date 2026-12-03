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

// Paints a 1080×1920 Instagram-story card for a member's level, returned as a PNG blob.
export async function drawLevelCard(me: Me, level: number, style: CardStyle = "dawn"): Promise<Blob> {
  const P = PALETTES[style];
  const t = i18n.t.bind(i18n);
  await Promise.all([
    document.fonts.load('italic 600 96px "Playfair Display Variable"'),
    document.fonts.load('600 64px "Playfair Display Variable"'),
    document.fonts.load('500 36px "Instrument Sans Variable"'),
  ]).catch(() => undefined);
  const avatar = await loadImage(me.avatar);

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  // calm linen → sage sky
  const bg = g.createLinearGradient(0, 0, 0, H);
  P.bg.forEach((c, i) => bg.addColorStop(i / (P.bg.length - 1), c));
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // soft sun
  const sun = g.createRadialGradient(W * 0.72, P.sunY, 20, W * 0.72, P.sunY, 520);
  sun.addColorStop(0, P.sun);
  sun.addColorStop(1, "rgba(0,0,0,0)");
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
  g.shadowBlur = 60;
  g.beginPath();
  g.arc(cx, cy, r + 22, 0, Math.PI * 2);
  g.fillStyle = ring;
  g.fill();
  g.restore();
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  g.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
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

  if (me.champion) {
    const crest = await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(crestSvg(150))).catch(() => null);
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

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
}
