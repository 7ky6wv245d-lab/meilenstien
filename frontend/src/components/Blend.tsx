import { cn } from "@/lib/utils";

const FLIES = [
  { left: "12%", top: "62%", delay: "0s" },
  { left: "27%", top: "38%", delay: "2.1s" },
  { left: "46%", top: "70%", delay: "4.3s" },
  { left: "63%", top: "34%", delay: "1.2s" },
  { left: "81%", top: "58%", delay: "3.4s" },
  { left: "92%", top: "40%", delay: "5.6s" },
];

// The seam where a bright (dawn) zone meets a dark (dusk) zone: gradient sky, glowing horizon, a breathing sun.
export default function Blend({ to, sun = "70%", className }: { to: "dusk" | "dawn"; sun?: string; className?: string }) {
  return (
    <div className={cn(to === "dusk" ? "blend-to-dusk" : "blend-to-dawn", "h-40 md:h-56", className)} aria-hidden data-testid={`blend-to-${to}`}>
      <div className="blend-sun" style={{ left: sun }} />
      <div className="blend-horizon" />
      {FLIES.map((f, i) => (
        <span key={i} className="firefly" style={{ left: f.left, top: f.top, animationDelay: f.delay }} />
      ))}
    </div>
  );
}
