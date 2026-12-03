import i18n from "@/i18n";
import type { Me } from "./types";
import { fmtNum } from "./format";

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
export async function drawLevelCard(me: Me, level: number): Promise<Blob> {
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
  bg.addColorStop(0, "#f6f1e7");
  bg.addColorStop(0.55, "#e7ecdf");
  bg.addColorStop(1, "#cfdcc9");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // soft sun
  const sun = g.createRadialGradient(W * 0.72, 420, 20, W * 0.72, 420, 520);
  sun.addColorStop(0, "rgba(241,213,138,0.55)");
  sun.addColorStop(1, "rgba(241,213,138,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);

  // topographic lines
  g.strokeStyle = "rgba(45,106,79,0.14)";
  g.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    const y = 1260 + i * 44;
    g.moveTo(0, y);
    g.bezierCurveTo(260, y - 90 + i * 4, 620, y + 110 - i * 5, W, y - 30);
    g.stroke();
  }

  // frame
  g.strokeStyle = "rgba(181,121,74,0.55)";
  g.lineWidth = 3;
  g.strokeRect(56, 56, W - 112, H - 112);
  g.strokeStyle = "rgba(181,121,74,0.25)";
  g.lineWidth = 1.5;
  g.strokeRect(74, 74, W - 148, H - 148);

  g.textAlign = "center";
  g.fillStyle = "#2d6a4f";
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
  g.fillStyle = "#b5794a";
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = "#f6f1e7";
  g.stroke();
  g.fillStyle = "#fbf8f2";
  g.font = '600 80px "Playfair Display Variable", serif';
  g.fillText(String(level), cx + r * 0.72, cy + r * 0.72 + 28);

  g.fillStyle = "#b5794a";
  g.font = '600 34px "Instrument Sans Variable", sans-serif';
  g.fillText(t("card.level", { n: level }).split("").join(" "), W / 2, 1010);

  g.fillStyle = "#1f2b25";
  g.font = 'italic 600 104px "Playfair Display Variable", serif';
  g.fillText(t(`levels.${level}`), W / 2, 1130);

  g.fillStyle = "#2d6a4f";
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
  g.fillStyle = "#4a5a50";
  g.fillText(stats.join("   ·   "), W / 2, 1330);

  g.fillStyle = "#1f2b25";
  g.font = 'italic 500 44px "Playfair Display Variable", serif';
  g.fillText(`„${t("landing.title1")} ${t("landing.title2")}“`, W / 2, 1690);
  g.fillStyle = "#5f6f63";
  g.font = '500 28px "Instrument Sans Variable", sans-serif';
  g.fillText(t("card.footer"), W / 2, 1760);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
}
