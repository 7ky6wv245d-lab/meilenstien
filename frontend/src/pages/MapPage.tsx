import { useTranslation } from "react-i18next";
import ImpactMap from "@/components/ImpactMap";
import ActivityTicker from "@/components/ActivityTicker";

export default function MapPage() {
  const { t } = useTranslation();
  return (
    <div>
      <div className="mx-auto max-w-[1280px] px-5 pt-14 md:px-8">
        <h1 className="font-serif text-4xl font-semibold md:text-5xl" data-testid="map-title">{t("map.title")}</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">{t("map.subtitle")}</p>
      </div>
      <div className="mt-8"><ActivityTicker /></div>
      <div className="mx-auto mt-8 max-w-[1280px] px-5 md:px-8">
        <ImpactMap height="min(70vh, 680px)" />
      </div>
    </div>
  );
}
