"use client";

import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { useGetStagesQuery } from "@/store/api/stagesApi";
import { sortStagesByOrder, getStageAccent, getStageVisual } from "@/lib/stageVisuals";
import { StageGeometry } from "@/components/math/StageGeometry";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/Button";
import { MathWorldLoading } from "@/components/ui/MathWorldLoading";
import styles from "./MathematicalArchitecture.module.css";
import { AccentHeadingText } from "@/components/ui/AccentHeadingText";

export function StagesSection() {
  const t = useTranslations();
  const locale = useLocale();
  const ar = locale === "ar";
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;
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
      <div className={styles.stageList}>
        {sortStagesByOrder(stages).map((stage,index)=>(
          <Link key={stage.Id} href={`/stages/${stage.Id}`} className={styles.stageEntry}
            style={{"--stage-color":getStageAccent(stage)} as CSSProperties}>
            <div>
              <span className={styles.stageNumber} aria-hidden="true"><i/><span dir="ltr">{String(index+1).padStart(2,"0")}</span></span>
              <h3>{ar?stage.NameAr:stage.NameEn}</h3>
              <p>{(ar?stage.DescriptionAr:stage.DescriptionEn)?.trim()||(ar?"استكشف هذه المرحلة وفئاتها ومسائلها التعليمية.":"Explore the learning stage, topics and practice questions.")}</p>
              <span className={styles.stageLink} data-stage-explore>{t("common.explore")}<Arrow aria-hidden="true"/></span>
            </div>
            <div className={styles.stageFigure} aria-hidden="true"><StageGeometry variant={getStageVisual(stage).index}/></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
