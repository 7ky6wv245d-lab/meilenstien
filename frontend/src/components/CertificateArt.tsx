import { useTranslation } from "react-i18next";
import type { Certificate } from "@/lib/types";
import { fmtDate, fmtNum, title, unitLabel } from "@/lib/format";

// The digital artwork certificate: engraved frame, topographic lines, brass seal, persona portrait.
export default function CertificateArt({ cert }: { cert: Certificate }) {
  const { t } = useTranslation();
  const goal = cert.unit === "rsvp" ? t("types.cleanup") : `${fmtNum(cert.goal)} ${unitLabel(cert.unit)}`;
  return (
    <div
      className="relative aspect-[1.414] w-full overflow-hidden rounded-xl border border-copper/40 bg-[#0e1111] p-[3%] shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
      data-testid={`certificate-art-${cert.id}`}
    >
      <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 1414 1000" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 9 }).map((_, i) => (
          <path
            key={i}
            d={`M0 ${640 + i * 26} C 300 ${560 + i * 22}, 520 ${780 + i * 18}, 860 ${660 + i * 20} S 1300 ${600 + i * 24}, 1414 ${700 + i * 18}`}
            stroke="#28332c"
            strokeWidth="1.4"
            fill="none"
          />
        ))}
        <rect x="22" y="22" width="1370" height="956" fill="none" stroke="#d4a373" strokeWidth="2.5" />
        <rect x="38" y="38" width="1338" height="924" fill="none" stroke="#d4a373" strokeWidth="0.8" opacity="0.7" />
        {[[38, 38], [1376, 38], [38, 962], [1376, 962]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="9" fill="#0e1111" stroke="#d4a373" strokeWidth="1.5" />
        ))}
      </svg>
      <div className="relative flex h-full flex-col items-center justify-center text-center">
        <span className="text-[clamp(7px,1.1vw,11px)] uppercase tracking-[0.35em] text-copper">
          {t("cert.heading")} · Meilenstein
        </span>
        <img
          src={cert.avatar}
          alt=""
          className="my-[2.5%] aspect-square w-[13%] rounded-full object-cover ring-2 ring-copper/70"
        />
        <span className="font-serif text-[clamp(9px,1.4vw,15px)] italic text-moss">{t("cert.certifies")}</span>
        <span className="mt-[1%] font-serif text-[clamp(16px,3.4vw,38px)] font-semibold leading-tight" data-testid="certificate-name">
          {cert.game_name}
        </span>
        <span className="mt-[1%] font-serif text-[clamp(9px,1.4vw,15px)] italic text-moss">{t("cert.completed")}</span>
        <span className="mt-[1.5%] font-serif text-[clamp(12px,2.2vw,26px)] font-semibold text-copper">{title({ title_de: cert.challenge_title_de, title_en: cert.challenge_title_en })}</span>
        <span className="tnum mt-[1%] text-[clamp(8px,1.1vw,12px)] text-muted-foreground">
          {goal} · {cert.location}
        </span>
      </div>
      <div className="absolute bottom-[6%] left-[5%] text-left text-[clamp(7px,0.95vw,11px)] text-muted-foreground">
        <div className="tnum">{t("cert.serial")} {cert.serial}</div>
        <div className="tnum">{fmtDate(cert.issued_at)}</div>
      </div>
      <div className="absolute bottom-[5%] right-[5%] flex aspect-square w-[12%] items-center justify-center rounded-full border-2 border-copper/80 bg-forest">
        <div className="flex aspect-square w-[82%] flex-col items-center justify-center rounded-full border border-copper/60">
          <span className="font-serif text-[clamp(5px,0.8vw,10px)] font-semibold tracking-widest text-copper">MEILENSTEIN</span>
          <span className="font-serif text-[clamp(5px,0.7vw,9px)] italic text-copper/80">Berlin</span>
        </div>
      </div>
    </div>
  );
}
