// The champion's crest: a shield with a laurel and a small crown. Plain SVG string so the
// map marker (Leaflet divIcon) and React views share the exact same artwork.
export function crestSvg(size = 40): string {
  return `<svg width="${size}" height="${size * 1.15}" viewBox="0 0 40 46" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1d58a"/><stop offset="0.55" stop-color="#c9963f"/><stop offset="1" stop-color="#9a6b2a"/></linearGradient></defs>
  <path d="M12 9 L15 3 L20 8 L25 3 L28 9 Z" fill="url(#cg)" stroke="#7a5320" stroke-width="0.8"/>
  <path d="M6 11 H34 V24 C34 33 27 39 20 43 C13 39 6 33 6 24 Z" fill="url(#cg)" stroke="#7a5320" stroke-width="1.2"/>
  <path d="M10 14 H30 V24 C30 31 25 35.5 20 38.5 C15 35.5 10 31 10 24 Z" fill="#fbf8f2" opacity="0.92"/>
  <path d="M14 30 C12 26 12.5 21 15 18 M26 30 C28 26 27.5 21 25 18" fill="none" stroke="#2d6a4f" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M13.6 26 l-1.8 -1 M13.2 22.5 l-1.8 -0.6 M14.5 19.6 l-1.5 -1.2 M26.4 26 l1.8 -1 M26.8 22.5 l1.8 -0.6 M25.5 19.6 l1.5 -1.2" stroke="#2d6a4f" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="20" cy="24" r="3.2" fill="#b5794a"/>
</svg>`;
}

export default function Crest({ size = 40, className }: { size?: number; className?: string }) {
  return <span className={className} style={{ display: "inline-block", lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: crestSvg(size) }} />;
}
