"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { LockKeyhole, ArrowUpLeft, ArrowUpRight } from "lucide-react";

import { Link } from "@/i18n/routing";
import type { Stage } from "@/store/api/stagesApi";
import { getStageAccent, getStageVisual } from "@/lib/stageVisuals";
import styles from "@/components/home/MathematicalArchitecture.module.css";
import { StageGeometry } from "@/components/math/StageGeometry";

interface StagePremiumCardProps {
  stage: Stage;
  index: number;
  locale: string;
  locked?: boolean;
}

/** A calm alternative to the original 3D rotating stage card. */
export function StagePremiumCard({ stage, locale, locked = false }: StagePremiumCardProps) {
  const t = useTranslations();
  const visual = getStageVisual(stage);
  const tones = ["text-cyan-700 dark:text-cyan-300", "text-orange-700 dark:text-orange-300", "text-emerald-700 dark:text-emerald-300", "text-violet-700 dark:text-violet-300"] as const;
  const tone = tones[visual.index % tones.length];
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;

  return (
    <Link
      href={locked ? "/learning-stage" : `/stages/${stage.Id}`}
      className="group relative grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(82px,.42fr)] items-center gap-3 border-b border-border px-2 py-5 transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-[-3px] min-[541px]:flex min-[541px]:flex-col min-[541px]:items-stretch min-[541px]:gap-4 min-[541px]:border-e min-[541px]:px-4 min-[541px]:py-6"
      style={{ "--stage-color": getStageAccent(stage) } as CSSProperties}
    >
      <div className="min-w-0 min-[541px]:order-2">
        <span className={styles.stageNumber} aria-hidden="true"><i/><span dir="ltr">{String(stage.Order > 0 ? stage.Order : visual.ordinal).padStart(2, "0")}</span></span>
        <h3 className={`mt-3 break-words text-lg font-extrabold leading-snug min-[541px]:text-xl ${tone}`}>
          {locale === "ar" ? stage.NameAr : stage.NameEn}
        </h3>
        <p className="mt-3 break-words text-sm leading-6 text-muted-foreground">
          {(locale === "ar" ? stage.DescriptionAr : stage.DescriptionEn)?.trim()
            || (locale === "ar" ? "استكشف هذه المرحلة وفئاتها ومسائلها التعليمية." : "Explore the learning stage, topics and practice questions.")}
        </p>
        <div data-stage-explore className={`mt-4 flex min-h-11 items-center gap-2 text-sm font-bold ${tone}`}>
          <span>{t("common.explore")}</span><Arrow className="h-4 w-4 shrink-0" aria-hidden="true"/>
          {locked && <LockKeyhole className="h-4 w-4 shrink-0" aria-hidden="true"/>}
        </div>
      </div>
      <div className={styles.stageFigure} aria-hidden="true"><StageGeometry variant={visual.index}/></div>
    </Link>
  );
}
