import { useQuery } from "@tanstack/react-query";
import type { FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";
import { apiGet } from "./api";
import type { Impact } from "./types";

export type Districts = FeatureCollection<Polygon | MultiPolygon, { name: string }>;

export function useDistricts() {
  return useQuery({ queryKey: ["districts"], queryFn: () => apiGet<Districts>("/districts"), staleTime: Infinity });
}

export function useImpact() {
  return useQuery({ queryKey: ["impact"], queryFn: () => apiGet<Impact>("/impact"), refetchInterval: 60_000 });
}

function inRing(lng: number, lat: number, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi) inside = !inside;
  }
  return inside;
}

// Mirrors backend/lib/geo.py district_at() so the form shows the district before saving.
export function districtAt(geo: Districts | undefined, lat: number, lng: number): string | null {
  for (const f of geo?.features ?? []) {
    const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const poly of polys) {
      if (inRing(lng, lat, poly[0]) && !poly.slice(1).some((h) => inRing(lng, lat, h))) return f.properties.name;
    }
  }
  return null;
}

export const BERLIN: [number, number] = [52.505, 13.405];
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
export const TYPE_COLOR: Record<string, string> = { run: "#d4a373", cleanup: "#52b788", steps: "#9fb8ad" };
