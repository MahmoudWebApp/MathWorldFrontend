"use client";

import { useTranslations } from "next-intl";
import snapshot from '@/static-data/snapshot.json';
import styles from "./MathematicalArchitecture.module.css";
import { AccentHeadingText } from "@/components/ui/AccentHeadingText";
import { PublicStageGrid } from "@/components/stages/PublicStageGrid";

export function StagesSection() {
  const t = useTranslations();
  const stages = snapshot.stages;
  if (!stages.length) return null;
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
