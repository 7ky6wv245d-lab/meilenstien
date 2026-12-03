import { SignIn, SignUp } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { HERO } from "@/lib/format";

export default function AuthPage({ mode }: { mode: "sign-in" | "sign-up" }) {
  const { t } = useTranslation();
  return (
    <div className="zone-dawn"><div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-[1280px] items-center gap-10 px-5 py-12 md:px-8 lg:grid-cols-2">
      <div className="relative hidden h-[560px] overflow-hidden rounded-xl lg:block">
        <img src={HERO} alt="" className="absolute inset-0 size-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
        <p className="absolute bottom-8 left-8 right-8 font-serif text-3xl italic leading-snug">{t("auth.side")}</p>
      </div>
      <div className="flex justify-center" data-testid={`${mode}-panel`}>
        {mode === "sign-in" ? <SignIn routing="path" path="/sign-in" /> : <SignUp routing="path" path="/sign-up" />}
      </div>
    </div></div>
  );
}
