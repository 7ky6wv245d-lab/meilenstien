import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { Certificate } from "@/lib/types";
import CertificateArt from "@/components/CertificateArt";
import { buttonVariants } from "@/components/ui/button";

export default function CertificatePage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ["certificate", id], queryFn: () => apiGet<Certificate>(`/certificates/${id}`), retry: false });
  return (
    <div className="mx-auto max-w-4xl px-5 pt-14 md:px-8">
      {q.isPending && <div className="aspect-[1.414] animate-pulse rounded-xl bg-surface" />}
      {q.isError && <p className="py-24 text-center text-muted-foreground" data-testid="cert-not-found">{t("cert.notFound")}</p>}
      {q.data && (
        <>
          <CertificateArt cert={q.data} />
          <div className="mt-6 flex gap-3">
            <a href={`/api/certificates/${q.data.id}/pdf`} target="_blank" rel="noreferrer" className={buttonVariants()} data-testid="cert-page-download">
              <Download className="size-4" /> {t("atelier.download")}
            </a>
            <Link to="/challenges" className={buttonVariants({ variant: "outline" })} data-testid="cert-page-challenges">{t("landing.ctaSignedIn")}</Link>
          </div>
        </>
      )}
    </div>
  );
}
