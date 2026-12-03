import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CircleMarker, GeoJSON, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { divIcon } from "leaflet";
import type { Layer, PathOptions } from "leaflet";
import type { Feature, Geometry } from "geojson";
import "leaflet/dist/leaflet.css";
import { BERLIN, TILE_ATTR, TILE_URL, TYPE_COLOR, useDistricts, useImpact } from "@/lib/geo";
import type { DistrictImpact } from "@/lib/types";
import { fmtNum, title } from "@/lib/format";
import { cn } from "@/lib/utils";
import { crestSvg } from "@/components/Crest";
import { useRivalry } from "@/components/RivalryBoard";

const CREST_ICON = divIcon({ html: `<div class="crest-glow crest-bob">${crestSvg(44)}</div>`, className: "crest-marker", iconSize: [44, 51], iconAnchor: [22, 26] });

const score = (d?: DistrictImpact) => (d ? d.completions * 2 + d.active_challenges + d.km / 10 + d.steps / 50000 : 0);

interface Props {
  height?: number | string;
  interactive?: boolean;
  className?: string;
}

export default function ImpactMap({ height = 520, interactive = true, className }: Props) {
  const { t } = useTranslation();
  const geo = useDistricts();
  const impact = useImpact();
  const reign = useRivalry().data?.reigning ?? null;
  const [selected, setSelected] = useState<string | null>(null);
  const byName = useMemo(() => new Map((impact.data?.districts ?? []).map((d) => [d.name, d])), [impact.data]);
  const max = Math.max(1, ...[...byName.values()].map(score));
  const sel = selected ? byName.get(selected) : undefined;

  const style = (f?: Feature<Geometry, { name: string }>): PathOptions => {
    const s = score(byName.get(f?.properties.name ?? "")) / max;
    const on = f?.properties.name === selected;
    const crowned = f?.properties.name === reign?.district;
    return {
      color: on ? "#eef0e8" : crowned ? "#f1d58a" : s > 0 ? "#d9a066" : "#3e4f44",
      weight: on ? 2.5 : crowned ? 2.5 : 1.2,
      fillColor: s > 0 ? "#d9a066" : "#1d2923",
      fillOpacity: s > 0 ? 0.12 + s * 0.55 : 0.35,
      className: crowned ? "district-crowned" : s > 0.45 ? "district-lit" : undefined,
    };
  };

  const onEach = (f: Feature<Geometry, { name: string }>, layer: Layer) => {
    layer.on({ click: () => setSelected(f.properties.name) });
    layer.bindTooltip(f.properties.name, { sticky: true, className: "district-tip" });
  };

  return (
    <div className={cn("relative isolate overflow-hidden rounded-xl border border-border", className)} style={{ height }} data-testid="impact-map">
      {geo.data && (
        <MapContainer center={BERLIN} zoom={10} minZoom={9} maxZoom={15} scrollWheelZoom={interactive} dragging={interactive} zoomControl={interactive} className="size-full bg-surface-2">
          <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
          <GeoJSON key={`${impact.dataUpdatedAt}-${selected}-${reign?.district}`} data={geo.data} style={style} onEachFeature={onEach} />
          {reign && (
            <Marker position={[reign.lat, reign.lng]} icon={CREST_ICON} eventHandlers={{ click: () => setSelected(reign.district) }}>
              <Popup>
                <p className="font-serif text-sm font-semibold" data-testid="map-crest-popup">{t("rivalry.reigning")}: {reign.district}</p>
                <p className="text-xs opacity-70">{t("rivalry.points", { n: reign.points })}</p>
              </Popup>
            </Marker>
          )}
          {(impact.data?.pins ?? []).map((p) => (
            <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={7} pathOptions={{ color: "#16201b", weight: 2, fillColor: TYPE_COLOR[p.type], fillOpacity: 1, className: "pin-pulse" }}>
              <Popup>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-wider opacity-60">{t(`types.${p.type}`)}{p.district && ` · ${p.district}`}</p>
                  <p className="font-serif text-sm font-semibold">{title(p)}</p>
                  <Link to={`/challenges/${p.id}`} className="text-xs text-[#d4a373] underline" data-testid={`map-pin-link-${p.id}`}>{t("map.open")}</Link>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      )}
      {!geo.data && <div className="size-full animate-pulse bg-surface" />}

      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="pointer-events-auto w-full max-w-xs rounded-lg border border-border bg-background/85 p-4 backdrop-blur-md" data-testid="map-district-panel">
          {sel ? (
            <>
              <p className="font-serif text-lg">{sel.name}</p>
              {score(sel) === 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">{t("map.dark")}</p>
              ) : (
                <dl className="tnum mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <dt className="text-muted-foreground">{t("map.completions")}</dt><dd data-testid="map-panel-completions">{sel.completions}</dd>
                  <dt className="text-muted-foreground">{t("map.cleanups")}</dt><dd>{sel.cleanups}</dd>
                  <dt className="text-muted-foreground">{t("map.km")}</dt><dd>{fmtNum(sel.km)}</dd>
                  <dt className="text-muted-foreground">{t("map.steps")}</dt><dd>{fmtNum(sel.steps)}</dd>
                  <dt className="text-muted-foreground">{t("map.active")}</dt><dd>{sel.active_challenges}</dd>
                </dl>
              )}
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{t("map.legend")}</p>
          )}
        </div>
        <div className="pointer-events-auto hidden gap-3 rounded-full border border-border bg-background/85 px-3 py-1.5 text-[11px] backdrop-blur-md sm:flex">
          {(["run", "cleanup", "steps"] as const).map((k) => (
            <span key={k} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: TYPE_COLOR[k] }} />{t(`types.${k}`)}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
