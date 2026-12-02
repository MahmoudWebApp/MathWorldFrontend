"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { useGetStagesQuery } from "@/store/api/stagesApi";
import { Button } from "@/components/ui/Button";
import { MathWorldLoading } from "@/components/ui/MathWorldLoading";
import styles from "./MathematicalArchitecture.module.css";
import { AccentHeadingText } from "@/components/ui/AccentHeadingText";
import { PublicStageGrid } from "@/components/stages/PublicStageGrid";

export function StagesSection() {
  const t = useTranslations();
  const locale = useLocale();
  const authLoading = useSelector((state: RootState) => state.auth.isLoading);
  const { data: stages, isLoading, isError, refetch } = useGetStagesQuery(locale, {
    refetchOnMountOrArgChange: 120,
  });
  if (isLoading || authLoading) return <section className="flex min-h-72 items-center justify-center py-16" aria-busy="true"><MathWorldLoading compact/></section>;
  if (isError) return <section className="py-16 text-center"><p className="mb-4 text-muted-foreground">{t("common.errorLoadingData")}</p><Button variant="outline" onClick={()=>void refetch()}>{t("common.retry")}</Button></section>;
  if (!stages?.length) return null;
  return (
    <section className={styles.stageSection} data-architecture-stages>
      <header className={styles.stageIntro}>
        <div><p className={styles.stageKicker}>{t("stages.title")}</p><h2 className={styles.stageHeading}><AccentHeadingText text={t("stages.heading")} /></h2></div>
        <p>{t("stages.subtitle")}</p>
      </header>
      <PublicStageGrid stages={stages}/>
    </section>
  );
}
