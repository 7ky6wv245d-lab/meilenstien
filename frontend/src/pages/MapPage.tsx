import { useTranslation } from "react-i18next";
import ImpactMap from "@/components/ImpactMap";
import ActivityTicker from "@/components/ActivityTicker";
import RivalryBoard from "@/components/RivalryBoard";
import PageHero from "@/components/PageHero";

export default function MapPage() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHero>
        <h1 className="font-serif text-4xl font-semibold md:text-5xl" data-testid="map-title">{t("map.title")}</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">{t("map.subtitle")}</p>
      </PageHero>
      <ActivityTicker />
      <div className="mx-auto mt-8 grid max-w-[1280px] gap-6 px-5 md:px-8 lg:grid-cols-12">
        <ImpactMap height="min(72vh, 720px)" className="lg:col-span-8" />
        <RivalryBoard className="lg:col-span-4" />
      </div>
    </div>
  );
}
