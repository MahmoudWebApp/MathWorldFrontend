"use client";

import { useTranslations, useLocale } from "next-intl";
import { pickLocaleText } from "@/i18n/text";
import { Calculator, Star, CheckCircle2, AlertCircle, Sparkles, RotateCcw, HeartOff } from "lucide-react";
import { DirectionalArrow } from "@/components/ui/DirectionalNavigation";

import { Link } from "@/i18n/routing";
import type { ProblemPreview } from "@/store/api/types";
import { Badge } from "@/components/ui/Badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/Tooltip";
import {ProblemTitle} from '@/components/problems/ProblemTitle';
import { StageIconBadge } from "@/components/stages/StageIconBadge";
import { usePathname } from "@/i18n/routing";
import { getStageAccent } from "@/lib/stageVisuals";
import { TopicGeometry, topicGeometryKind } from "@/components/math/TopicGeometry";

interface ProblemCardProps {
  problem: ProblemPreview;
  compact?: boolean;
  compactCollection?: boolean;
  href?: string;
  showContext?: boolean;
  onReset?: () => void;
  resetDisabled?: boolean;
  onRemoveFavorite?: () => void;
  removeFavoriteDisabled?: boolean;
}

/** A readable, accessible preview. A green check is never used for unsolved work. */
export function ProblemCard({ problem, compact=false, compactCollection=false, href, showContext=true, onReset, resetDisabled=false, onRemoveFavorite, removeFavoriteDisabled=false }: ProblemCardProps) {
  const dense = compact || compactCollection;
  const t = useTranslations();
  const pathname = usePathname();
  const inStudentWorkspace = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const locale = useLocale();
  const stageIdentity = { Id: problem.StageId, Name: problem.StageName };
  const stageAccent = getStageAccent(stageIdentity);

  const destination = href ?? `${inStudentWorkspace ? "/dashboard" : ""}/problems/${problem.Id}`;
  return (
    <article data-compact-collection={compactCollection || undefined} className={"brand-surface atlas-surface atlas-problem-card mw-topic-surface min-w-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4 border "+(dense?"p-2.5":"px-3 py-3 sm:px-4")}
      style={{ "--stage-accent": stageAccent } as import("react").CSSProperties}>
      <Link href={destination} className="group flex min-w-0 flex-1 items-start gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-primary sm:gap-3">
            <span aria-hidden="true" className={"flex shrink-0 items-center justify-center atlas-topic-glyph "+(dense?"h-8 w-8":"h-10 w-10")}
              style={{ color: stageAccent, backgroundColor: stageAccent + '17' }}>
              {typeof problem.CategoryId === "number" && topicGeometryKind(problem.CategoryId) ? <TopicGeometry categoryId={problem.CategoryId} className="h-6 w-6"/> : <Calculator className="h-5 w-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <ProblemTitle text={problem.Title} className={"font-bold text-foreground transition-colors "+(dense?"text-sm leading-5":"text-base leading-6")}/>
              <div className={"flex min-w-0 flex-wrap items-center "+(dense?"mt-1 gap-1":"mt-1.5 gap-1.5")}>
                {typeof problem.IsSolved === "boolean" && typeof problem.HasAttempted === "boolean" &&
                  (problem.IsSolved ? (
                    <Tooltip><TooltipTrigger asChild><span role="img" aria-label={pickLocaleText(locale, "محلولة", "Solved", "Opgelost")} className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"><CheckCircle2 aria-hidden="true" className="h-4 w-4" /></span></TooltipTrigger><TooltipContent>{pickLocaleText(locale, "محلولة", "Solved", "Opgelost")}</TooltipContent></Tooltip>
                  ) : problem.HasAttempted ? (
                    <Badge variant="secondary" className="gap-1 border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300">
                      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
                      {pickLocaleText(locale, "تحتاج مراجعة", "Needs review", "Moet worden herhaald")}
                    </Badge>
                  ) : (
                    <span className="inline-flex min-h-6 shrink-0 items-center gap-1.5 rounded-full border border-[#ff2399]/20 bg-[#ff2399]/10 px-2.5 py-0.5 text-xs font-bold text-[#c51678] dark:text-[#ff79be]"><Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{pickLocaleText(locale, "جديدة", "New", "Nieuw")}</span>
                  ))}
                {showContext && !compactCollection && problem.StageName && (
                  <Badge variant="secondary" className="max-w-full gap-1.5 rounded-lg border bg-background/80 text-foreground [overflow-wrap:anywhere]" style={{ borderColor: stageAccent + '34' }}>
                    <StageIconBadge stage={stageIdentity} size="xs" className="border-0 bg-transparent shadow-none" />
                    {problem.StageName}
                  </Badge>
                )}
                {showContext && problem.CategoryName && (
                  <Badge variant="outline" className="mw-topic-action max-w-full rounded-lg whitespace-normal text-start [overflow-wrap:anywhere]">
                    {problem.CategoryName}
                  </Badge>
                )}
              </div>
            </div>
      </Link>
      <div className={"flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:w-auto sm:max-w-[55%] sm:shrink-0 sm:justify-end "+(compactCollection?"":"border-t border-border/60 pt-1.5 sm:border-t-0 sm:border-s sm:ps-4 sm:pt-0")}>
            {typeof problem.Points === "number" ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold mw-reward mw-points-chip"
                aria-label={pickLocaleText(locale, "النقاط: ", "Points: ", "Punten: ") + problem.Points}>
                <Star aria-hidden="true" className="h-4 w-4 fill-reward-gold-bright mw-reward-icon" />
                <span className="tabular-nums">{problem.Points}</span>
              </span>
            ) : <span aria-hidden="true" />}
      {onReset && problem.IsSolved && <button type="button" disabled={resetDisabled} onClick={onReset} aria-label={pickLocaleText(locale, "إعادة التدريب", "Restart practice", "Oefenen opnieuw starten")} title={pickLocaleText(locale, "إعادة التدريب", "Restart practice", "Oefenen opnieuw starten")}
        className="mw-button-standard mw-button-semantic inline-flex min-h-11 min-w-11 items-center justify-center gap-1 px-1 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50">
        <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true"/>{!compactCollection && pickLocaleText(locale, "إعادة التدريب", "Restart practice", "Oefenen opnieuw starten")}
      </button>}
            <Link href={destination} className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-bold transition-colors hover:underline ${!problem.IsSolved && problem.HasAttempted ? "text-rose-700 dark:text-rose-300" : ""}`}
              style={problem.IsSolved || !problem.HasAttempted ? { color: stageAccent } : undefined}>
              {problem.IsSolved ? pickLocaleText(locale, "عرض المسألة", "View question", "Opgave bekijken") :
                problem.HasAttempted ? pickLocaleText(locale, "راجع الخطأ", "Review mistake", "Fout nakijken") : t("common.solveNow")}
              <DirectionalArrow direction="forward" className="h-4 w-4" />
            </Link>
      {onRemoveFavorite && <button type="button" data-remove-favorite disabled={removeFavoriteDisabled} onClick={onRemoveFavorite} aria-label={t('favorites.remove')} title={t('favorites.remove')}
        className="mw-button-standard mw-button-semantic inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-xs font-bold text-red-700 hover:bg-red-500/10 dark:text-red-300 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
        <HeartOff className="h-4 w-4 shrink-0" aria-hidden="true"/>{!compactCollection && t('favorites.remove')}
      </button>}
      </div>
    </article>
  );
}