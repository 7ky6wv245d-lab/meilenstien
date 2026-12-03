import Blend from "@/components/Blend";

// Bright "dawn" title band that melts into the dusk content below.
export default function PageHero({ children, sun }: { children: React.ReactNode; sun?: string }) {
  return (
    <>
      <div className="zone-dawn">
        <div className="mx-auto max-w-[1280px] px-5 pb-6 pt-14 md:px-8">{children}</div>
      </div>
      <Blend to="dusk" sun={sun} className="h-36 md:h-48" />
    </>
  );
}
