'use client';
import {useTranslations} from 'next-intl';
import {PublicStageGrid} from '@/components/stages/PublicStageGrid';
import {AccentHeadingText} from '@/components/ui/AccentHeadingText';
import styles from '@/components/home/MathematicalArchitecture.module.css';
import snapshot from '@/static-data/snapshot.json';
export default function StagesPageClient(){const t=useTranslations();return <section data-public-stage-atlas className={styles.stageSection}><div className="relative"><header className={styles.stageIntro}><div><p className={styles.stageKicker}>{t('stages.title')}</p><h1 className={styles.stageHeading}><AccentHeadingText text={t('stages.heading')}/></h1></div><p>{t('stages.subtitle')}</p></header><PublicStageGrid stages={snapshot.stages}/></div></section>}