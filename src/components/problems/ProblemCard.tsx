"use client";

import { useTranslations, useLocale } from "next-intl";
import { Calculator, Star, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { DirectionalArrow } from "@/components/ui/DirectionalNavigation";

import { Link } from "@/i18n/routing";
import type { ProblemPreview } from "@/store/api/types";
import { Badge } from "@/components/ui/Badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/Tooltip";
import {ProblemTitle} from '@/components/problems/ProblemTitle';
import { StageIconBadge } from "@/components/stages/StageIconBadge";
import { usePathname } from "@/i18n/routing";
import { getStageAccent } from "@/lib/stageVisuals";

interface ProblemCardProps {
  problem: ProblemPreview;
  compact?: boolean;
  href?: string;
  showContext?: boolean;
}

/** A readable, accessible preview. A green check is never used for unsolved work. */
export function ProblemCard({ problem, compact=false, href, showContext=true }: ProblemCardProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const inStudentWorkspace = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const locale = useLocale();
  const stageIdentity = { Id: problem.StageId, Name: problem.StageName };
  const stageAccent = getStageAccent(stageIdentity);

  return (
    <Link
      href={href ?? `${inStudentWorkspace ? "/dashboard" : ""}/problems/${problem.Id}`}
      className="group mx-auto block w-full max-w-5xl rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <article className={"brand-surface mw-topic-surface hover:shadow-md "+(compact?"rounded-2xl p-3":"rounded-3xl p-4 sm:p-5")}
        style={{ "--stage-accent": stageAccent } as import("react").CSSProperties}>
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex w-full min-w-0 items-start gap-3 sm:gap-4">
            <span aria-hidden="true" className={"flex shrink-0 items-center justify-center rounded-xl "+(compact?"h-9 w-9":"h-11 w-11 sm:h-12 sm:w-12")}
              style={{ color: stageAccent, backgroundColor: stageAccent + '17' }}>
              <Calculator className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <ProblemTitle text={problem.Title} className={"font-bold text-foreground transition-colors "+(compact?"text-sm leading-6":"text-base leading-7 sm:text-lg")}/>
              <div className={"flex min-w-0 flex-wrap items-center "+(compact?"mt-1.5 gap-1":"mt-2 gap-2")}>
                {typeof problem.IsSolved === "boolean" && typeof problem.HasAttempted === "boolean" &&
                  (problem.IsSolved ? (
                    <Tooltip><TooltipTrigger asChild><span role="img" aria-label={locale === "ar" ? "محلولة" : "Solved"} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"><CheckCircle2 aria-hidden="true" className="h-4 w-4" /></span></TooltipTrigger><TooltipContent>{locale === "ar" ? "محلولة" : "Solved"}</TooltipContent></Tooltip>
                  ) : problem.HasAttempted ? (
                    <Badge variant="secondary" className="gap-1 border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300">
                      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
                      {locale === "ar" ? "تحتاج مراجعة" : "Needs review"}
                    </Badge>
                  ) : (
                    <Tooltip><TooltipTrigger asChild><span role="img" aria-label={locale === "ar" ? "جديدة" : "New"} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff2399]/10 text-[#c51678] dark:text-[#ff79be]"><Sparkles aria-hidden="true" className="h-4 w-4" /></span></TooltipTrigger><TooltipContent>{locale === "ar" ? "جديدة" : "New"}</TooltipContent></Tooltip>
                  ))}
                {showContext && problem.StageName && (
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
          </div>
          <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
            {typeof problem.Points === "number" ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold mw-reward mw-points-chip"
                aria-label={(locale === "ar" ? "النقاط: " : "Points: ") + problem.Points}>
                <Star aria-hidden="true" className="h-4 w-4 fill-reward-gold-bright mw-reward-icon" />
                <span className="tabular-nums">{problem.Points}</span>
              </span>
            ) : <span aria-hidden="true" />}
            <span className={`inline-flex items-center gap-2 whitespace-nowrap text-sm font-bold transition-colors group-hover:underline ${!problem.IsSolved && problem.HasAttempted ? "text-rose-700 dark:text-rose-300" : ""}`}
              style={problem.IsSolved || !problem.HasAttempted ? { color: stageAccent } : undefined}>
              {problem.IsSolved ? (locale === "ar" ? "عرض المسألة" : "View question") :
                problem.HasAttempted ? (locale === "ar" ? "راجع الخطأ" : "Review mistake") : t("common.solveNow")}
              <DirectionalArrow direction="forward" className="h-4 w-4" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}