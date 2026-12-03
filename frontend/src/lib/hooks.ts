import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { apiGet, apiPatch } from "./api";
import type { Me } from "./types";

export function useMe() {
  const { isSignedIn } = useAuth();
  return useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Me>("/me"),
    enabled: !!isSignedIn,
    staleTime: 60_000,
  });
}

export function useLang() {
  const { i18n } = useTranslation();
  const { isSignedIn } = useAuth();
  const lang = i18n.language === "en" ? "en" : "de";
  const setLang = (l: "de" | "en") => {
    void i18n.changeLanguage(l);
    if (isSignedIn) void apiPatch<Me>("/me", { lang: l }).catch(() => undefined);
  };
  return { lang, setLang };
}
