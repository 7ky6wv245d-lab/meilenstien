import { useTranslation } from "react-i18next";
import { CircleMarker, GeoJSON, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { toast } from "sonner";
import { BERLIN, TILE_ATTR, TILE_URL, districtAt, useDistricts } from "@/lib/geo";
import { Label } from "@/components/ui/label";

export interface Place {
  district: string | null;
  lat: number | null;
  lng: number | null;
}

function ClickPin({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

// District list + optional pin. A dropped pin decides the district (same rule as the backend).
export default function PinPicker({ value, onChange, testPrefix }: { value: Place; onChange: (p: Place) => void; testPrefix: string }) {
  const { t } = useTranslation();
  const geo = useDistricts();
  const names = (geo.data?.features ?? []).map((f) => f.properties.name).sort((a, b) => a.localeCompare(b, "de"));

  const pick = (lat: number, lng: number) => {
    const d = districtAt(geo.data, lat, lng);
    if (!d) {
      toast.error(t("map.outside"));
      return;
    }
    onChange({ district: d, lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
  };

  return (
    <div className="space-y-2">
      <Label>{t("map.district")}</Label>
      <select
        value={value.district ?? ""}
        onChange={(e) => onChange({ district: e.target.value || null, lat: null, lng: null })}
        className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
        data-testid={`${testPrefix}-district-select`}
      >
        <option value="">{t("map.none")}</option>
        {names.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <p className="text-xs text-muted-foreground">
        {value.lat !== null && value.district ? t("map.pinSet", { d: value.district }) : t("map.pin")}
        {value.lat !== null && (
          <button type="button" className="ml-2 underline" onClick={() => onChange({ ...value, lat: null, lng: null })} data-testid={`${testPrefix}-pin-clear`}>
            {t("map.clear")}
          </button>
        )}
      </p>
      <div className="relative isolate h-48 overflow-hidden rounded-md border border-border" data-testid={`${testPrefix}-pin-map`}>
        {geo.data && (
          <MapContainer center={BERLIN} zoom={9} scrollWheelZoom={false} className="size-full bg-background">
            <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
            <GeoJSON data={geo.data} style={(f) => ({ color: f?.properties.name === value.district ? "#d4a373" : "#3e4c43", weight: 1, fillOpacity: f?.properties.name === value.district ? 0.25 : 0.05, fillColor: "#d4a373" })} key={value.district ?? "none"} />
            <ClickPin onPick={pick} />
            {value.lat !== null && value.lng !== null && (
              <CircleMarker center={[value.lat, value.lng]} radius={8} pathOptions={{ color: "#0e1111", weight: 2, fillColor: "#d4a373", fillOpacity: 1 }} />
            )}
          </MapContainer>
        )}
      </div>
    </div>
  );
}
