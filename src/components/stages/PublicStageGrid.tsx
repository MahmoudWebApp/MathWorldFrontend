"use client";

import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { pickLocaleText, pickLocalizedField } from "@/i18n/text";
import type { Stage } from "@/store/api/stagesApi";
import { sortStagesByOrder, getStageAccent, getStageVisual } from "@/lib/stageVisuals";
import { StageGeometry } from "@/components/math/StageGeometry";
import styles from "@/components/home/MathematicalArchitecture.module.css";

/** The original home card design is canonical on both public stage surfaces. */
export function PublicStageGrid({ stages }: { stages: readonly Stage[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const ar = locale === "ar";
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;
  return (
      <div className={styles.stageList} data-public-stage-grid>
        {sortStagesByOrder(stages).map((stage,index)=>(
          <Link key={stage.Id} href={`/stages/${stage.Id}`} className={styles.stageEntry} data-public-stage-card
            style={{"--stage-color":getStageAccent(stage)} as CSSProperties}>
            <div>
              <span className={styles.stageNumber} aria-hidden="true"><i/><span dir="ltr">{String(index+1).padStart(2,"0")}</span></span>
              <h3>{pickLocalizedField(locale,{ar:stage.NameAr,en:stage.NameEn,nl:stage.NameNl})}</h3>
              <p>{pickLocalizedField(locale,{ar:stage.DescriptionAr,en:stage.DescriptionEn,nl:stage.DescriptionNl}).trim()||pickLocaleText(locale,"استكشف هذه المرحلة وفئاتها ومسائلها التعليمية.","Explore the learning stage, topics and practice questions.","Ontdek dit niveau, de onderwerpen en oefenopgaven.")}</p>
              <span className={styles.stageLink} data-stage-explore>{t("common.explore")}<Arrow aria-hidden="true"/></span>
            </div>
            <div className={styles.stageFigure} aria-hidden="true"><StageGeometry variant={getStageVisual(stage).index}/></div>
          </Link>
        ))}
      </div>
  );
}
