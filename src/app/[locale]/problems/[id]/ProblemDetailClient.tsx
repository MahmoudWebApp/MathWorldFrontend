"use client";
import studio from './ProblemStudio.module.css';
import {journeyPresentation} from '@/lib/studentPresentation';
import {useFileProgress} from '@/components/ui/useFileProgress';

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { ANSWER_CELEBRATION_MS, CelebrationSeal, CelebrationSoundToggle, useCelebrationSound } from "@/components/ui/Celebration";
import { useParams, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useDispatch, useSelector } from "react-redux";
import {
  BookOpen,
  FileText,
  FileDown,
  Lightbulb,
  CheckCircle,
  Heart,
  Loader2,
  Lock,
  NotebookTabs,
  PlayCircle,
  RotateCcw,
  Send,
  Star,
  Target,
  XCircle,
} from "lucide-react";

import { Link, usePathname, useRouter } from "@/i18n/routing";
import { pickLocaleText } from "@/i18n/text";
import { useGetDailyChallengeQuery, useGetNextTrackProblemQuery, useGetTrackSelectionQuery } from "@/store/api/stagesApi";
import type { AppDispatch, RootState } from "@/store";
import {
  type AdminProblemOption,
  type AnswerResult,
  type MasteryStatus,
  type OptionForStudent,
  type ProblemAdminDetail,
  type ProblemDetail,
  type ProblemForPublic,
  type ProblemForStudent,
  problemsApi,
  useGetProblemDiagramQuery,
  useGetProblemQuery,
  type ProblemHints,
  useRevealProblemHintMutation,
  useExportProblemDocumentMutation,
  useSubmitAnswerMutation,
} from "@/store/api/problemsApi";
import {
  useToggleFavoriteMutation,
  useGetStudentEntitlementQuery,
} from "@/store/api/usersApi";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { StudentStageAccessNotice } from "@/components/stages/StudentStageAccessNotice";
import { LockedPremiumDialog } from "@/components/premium/LockedPremiumDialog";
import { DirectionalArrow } from "@/components/ui/DirectionalNavigation";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/Dialog";
import { LatexPreview } from "@/components/ui/LatexPreview";
import { RichText } from "@/components/ui/RichText";
import { StageIconBadge } from "@/components/stages/StageIconBadge";
import { getStageAccent } from "@/lib/stageVisuals";
import { GeometryDiagram, isGeometryScene } from "@/components/math/GeometryDiagram";
import { OriginalProblemVisual } from "@/components/math/OriginalProblemVisual";
import { AdminGeometryEditor } from "@/components/admin/AdminGeometryEditor";

function isStudentProblem(
  problem: ProblemDetail | undefined,
): problem is ProblemForStudent {
  return !!problem && "HasAttempted" in problem && "Options" in problem;
}

function isPublicProblem(
  problem: ProblemDetail | undefined,
): problem is ProblemForPublic {
  return !!problem && "Message" in problem && !("Options" in problem);
}

function isAdminProblem(
  problem: ProblemDetail | undefined,
): problem is ProblemAdminDetail {
  return !!problem && "TitleAr" in problem && "TitleEn" in problem;
}

function getYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

function YoutubeEmbed({ url }: { url: string }) {
  const videoId = getYouTubeVideoId(url);

  if (!videoId) {
    return null;
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}`}
        title="YouTube video player"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="h-full w-full"
      />
    </div>
  );
}

type OptionState = "idle" | "selected" | "correct" | "wrong";

function formatDuration(
  seconds: number | null | undefined,
  fallback: string,
  minuteUnit: string,
  secondUnit: string,
) {
  if (seconds === null || seconds === undefined) {
    return fallback;
  }

  if (seconds < 60) {
    return `${seconds} ${secondUnit}`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes} ${minuteUnit} ${remainingSeconds} ${secondUnit}`;
}

export default function ProblemPage() {
  const params = useParams<{ id: string }>();
  const locale = useLocale();
  const {isAuthenticated,user}=useSelector((state:RootState)=>state.auth);
  const problemId=Number.parseInt(params.id,10);
  const searchParams=useSearchParams();
  const viewerKey=JSON.stringify([isAuthenticated?user?.Id:null,user?.Role,user?.CurrentStageId,user?.SubscriptionType,Number(searchParams.get('trackId')??0)]);
  const query=useGetProblemQuery({Id:problemId,locale,viewerKey},{
    skip:Number.isNaN(problemId),refetchOnMountOrArgChange:true,
  });
  // Remount interaction state if the authoritative scope or problem changes.
  // RTK Query's currentData never supplies another route's previous response.
  const problem=query.error?undefined:query.currentData;
  const scope=isStudentProblem(problem)?problem.PracticeScopeId??0:"non-student";
  return <ProblemPageContent key={JSON.stringify([problemId,locale,scope,isStudentProblem(problem)?problem.PracticeCycleVersion??null:null,isAuthenticated,user?.Id])} query={query} viewerKey={viewerKey}/>;
}

function ProblemPageContent({query,viewerKey}:{query:ReturnType<typeof useGetProblemQuery>;viewerKey:string}) {
  const params = useParams<{ id: string }>();
  const learnerWorkspace = usePathname().startsWith("/dashboard/");
  const t = useTranslations();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const isArabic = locale === "ar";
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const problemId = Number.parseInt(params.id, 10);
  const challengeStageId = Number(searchParams.get('stageId') ?? 0);
  const challengeDate = searchParams.get('daily') ?? '';
  const challengeIndex = Number(searchParams.get('step') ?? -1);
  const challengeRequested = /^\d{4}-\d{2}-\d{2}$/.test(challengeDate) &&
    Number.isSafeInteger(challengeStageId) && challengeStageId > 0 &&
    Number.isSafeInteger(challengeIndex) && challengeIndex >= 0 && challengeIndex < 5;
  const { data: dailyChallenge } = useGetDailyChallengeQuery(challengeStageId, {
    skip: !challengeRequested,
  });
  const inDailyChallenge = challengeRequested &&
    dailyChallenge?.DateUtc === challengeDate &&
    dailyChallenge?.StageId === challengeStageId &&
    dailyChallenge.Problems[challengeIndex]?.Id === problemId;
  const questionCardRef = useRef<HTMLDivElement>(null);
  const attemptStartedAtRef = useRef(Date.now());

  const {isLoading,isFetching,error,refetch:refetchProblem}=query;
  const problem=error?undefined:query.currentData;

  // Optional forward-compatible geometry payload. Older API responses have no diagram.
  const rawDiagram: unknown = problem && "Diagram" in problem ? problem.Diagram : null;
  const embeddedDiagram = isGeometryScene(rawDiagram) ? rawDiagram : null;
  // Only skip when the authorized detail explicitly confirms absence.
  // Older servers and the admin editor retain the existing diagram request.
  const noDiagram = isStudentProblem(problem) && problem.HasDiagram === false;
  const { currentData: fetchedDiagram } = useGetProblemDiagramQuery(problemId, {
    skip: !problem || noDiagram || !!embeddedDiagram || !Number.isSafeInteger(problemId) || problemId <= 0,
  });
  const [diagramOverride, setDiagramOverride] = useState<{ problemId: number; scene: unknown } | null>(null);
  const remoteDiagram = diagramOverride?.problemId === problemId
    ? diagramOverride.scene
    : fetchedDiagram;
  const diagram = diagramOverride?.problemId === problemId && diagramOverride.scene === null
    ? null
    : isGeometryScene(remoteDiagram) ? remoteDiagram : embeddedDiagram;
  const studentProblem = isStudentProblem(problem) ? problem : null;
  const adminProblem = isAdminProblem(problem) ? problem : null;
  const selectedTrack = useGetTrackSelectionQuery(undefined,{skip:!learnerWorkspace||!isAuthenticated||user?.Role!=='Student'||challengeRequested});
  const trackId = Number(selectedTrack.currentData?.TrackId ?? 0);
  const requestedTrackId = Number(searchParams.get('trackId') ?? 0);
  const fromTrack = learnerWorkspace && Number.isSafeInteger(trackId) && trackId>0 && (!requestedTrackId||requestedTrackId===trackId);
  const trackCategoryId = Number(studentProblem?.CategoryId ?? 0);
  const requestedCategoryId = Number(searchParams.get('categoryId') ?? 0);
  const scopedPractice = fromTrack && !challengeRequested && !!studentProblem && Number.isSafeInteger(trackCategoryId) && trackCategoryId>0 && (!requestedCategoryId||requestedCategoryId===trackCategoryId);
  const nextQuery = useGetNextTrackProblemQuery({id:trackId,categoryId:trackCategoryId,afterProblemId:problemId},{skip:!scopedPractice||!Number.isSafeInteger(problemId)||problemId<=0});
  const nextPractice = !selectedTrack.isFetching && !selectedTrack.isError && studentProblem?.PracticeScopeId===trackId && !nextQuery.isFetching && !nextQuery.isError && nextQuery.currentData?.HasNext && nextQuery.currentData.TrackId===trackId && nextQuery.currentData.CategoryId===trackCategoryId && nextQuery.currentData.Problem?.CategoryId===trackCategoryId ? nextQuery.currentData.Problem : null;
  const nextPracticeUrl = nextPractice && nextPractice.Id!==problemId ? '/dashboard/problems/'+nextPractice.Id+'?trackId='+trackId+'&categoryId='+trackCategoryId+(nextPractice.RequiresRetry?'&retry=1':'') : null;
  const [navigatingNext, startNextTransition] = useTransition();
  const [requestedNext, setRequestedNext] = useState<string | null>(null);
  const nextKey = JSON.stringify([viewerKey, problemId, trackId, trackCategoryId]);
  const waitingNext = requestedNext === nextKey;
  const preparingNext = nextQuery.isFetching || selectedTrack.isFetching;
  useEffect(() => {
    if (!waitingNext || preparingNext) return;
    setRequestedNext(null);
    if (nextPracticeUrl) startNextTransition(() => router.push(nextPracticeUrl));
  }, [waitingNext, preparingNext, nextPracticeUrl, router]);
  const nextAction = nextPracticeUrl && !waitingNext && !navigatingNext ? (
    <Link href={nextPracticeUrl}
      className="inline-flex min-h-12 items-center justify-center gap-2 mw-button-primary mw-button-standard px-4 py-3 font-bold text-primary-foreground"
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        startNextTransition(() => router.push(nextPracticeUrl));
      }}>
      {pickLocaleText(locale, 'المسألة التالية', 'Next problem', 'Volgende opgave')}<DirectionalArrow direction="forward"/>
    </Link>
  ) : (
    <Button type="button" className="min-h-12" disabled={!preparingNext || waitingNext || navigatingNext}
      onClick={() => setRequestedNext(nextKey)}>
      {waitingNext || navigatingNext ? <span role="status" className="flex items-center gap-2">
        <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        {pickLocaleText(locale, 'جارٍ تجهيز المسألة التالية…', 'Preparing the next problem…', 'Volgende opgave voorbereiden…')}
      </span> : <>{pickLocaleText(locale, 'المسألة التالية', 'Next problem', 'Volgende opgave')}<DirectionalArrow direction="forward"/></>}
    </Button>
  );
  const trackBackUrl = scopedPractice ? '/dashboard/categories/'+trackId+'/'+trackCategoryId : '/dashboard/categories';


  // The detail response already contains the authoritative favorite state.
  const [favoriteBusy,setFavoriteBusy]=useState(false);

  const entitlementQuery = useGetStudentEntitlementQuery(undefined, {
    skip: !isAuthenticated || !studentProblem,
  });
  const entitlement=entitlementQuery.isError?undefined:entitlementQuery.currentData;
  const [revealHint,{isLoading:hintBusy}]=useRevealProblemHintMutation();
  const [hintError,setHintError]=useState(false);
  const [resultDialog,setResultDialog]=useState(false);
  const [hintData,setHintData]=useState<ProblemHints|null>(null);
  const [celebrate,setCelebrate]=useState(false);
  const celebrationSound=useCelebrationSound();
  useEffect(()=>{if(!celebrate)return;const timer=window.setTimeout(()=>{setCelebrate(false);setResultDialog(true);},ANSWER_CELEBRATION_MS);return ()=>window.clearTimeout(timer);},[celebrate,problemId,viewerKey]);
  const [exportDocument,{isLoading:exporting,reset:resetExport}]=useExportProblemDocumentMutation();
  const [exportError,setExportError]=useState(false);
  const fileProgress=useFileProgress();
  const exportOwner=useRef(viewerKey);
  exportOwner.current=viewerKey;
  useEffect(()=>()=>{exportOwner.current='';},[]);
  async function downloadProblem(format:'pdf'|'docx'){
    if(exporting||!entitlement?.IsPremium||!isCorrect||retryMode)return;
    const owner=exportOwner.current;
    const exportLang:'ar'|'en'|'nl' = locale === 'ar' ? 'ar' : locale === 'nl' ? 'nl' : 'en';
    setExportError(false);
    await fileProgress.run(async()=>{
      try{
      if(exportOwner.current!==owner)throw Error('Account changed');
      const blob=await exportDocument({problemId,language:exportLang,format}).unwrap();
      if(exportOwner.current!==owner)throw Error('Account changed');
      const mime=format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if(!(blob instanceof Blob)||blob.type.split(';',1)[0].trim().toLowerCase()!==mime||blob.size<100||blob.size>20_000_000)throw new Error('Invalid document');
      const signature=new Uint8Array(await blob.slice(0,5).arrayBuffer());
      if(exportOwner.current!==owner)return;
      const valid=format==='pdf'
        ?signature[0]===37&&signature[1]===80&&signature[2]===68&&signature[3]===70&&signature[4]===45
        :signature[0]===80&&signature[1]===75&&signature[2]===3&&signature[3]===4;
      if(!valid)throw new Error('Invalid document signature');
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement('a');
      anchor.href=url;anchor.download=`MathSuper-question-${problemId}-${exportLang}.${format}`;
      try{
        document.body.appendChild(anchor);anchor.click();
      }finally{
        anchor.remove();
        // Give mobile browsers time to hand the object URL to their download manager.
        window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
      }
      }finally{if(exportOwner.current===owner)resetExport();}
    });
  }

  const [toggleFavorite] = useToggleFavoriteMutation();
  const [submitAnswer, { isLoading: isSubmitting }] = useSubmitAnswerMutation();
  const submissionGate = useRef(false);


  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [localAnswerResult, setLocalAnswerResult] =
    useState<AnswerResult | null>(null);
  const [submissionDone, setSubmissionDone] = useState(false);
  const [retryMode, setRetryMode] = useState(false);
  const [pauseChallengeAdvance, setPauseChallengeAdvance] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [activeTab, setActiveTab] = useState<"question" | "video">("question");

  // The same dynamic route component can remain mounted when navigating
  // between question IDs. Never expose a previous question's selected answer,
  // result or pre-answer Premium solution in the next question.
  useEffect(() => {
    setSelectedOptionId(null);
    setLocalAnswerResult(null);
    setSubmissionDone(false);
    setRetryMode(false);
    setPauseChallengeAdvance(false);
    setSubmitError("");
    setActiveTab("question");
    setRequestedNext(null);
    setResultDialog(false);
    setHintData(null);
    setCelebrate(false);
    setHintError(false);
    setExportError(false);
    attemptStartedAtRef.current = Date.now();
  }, [problemId]);

  useEffect(() => {
    if (!studentProblem || retryMode) {
      return;
    }

    if (studentProblem.HasAttempted) {
      setSelectedOptionId(studentProblem.SelectedOptionId ?? null);
      setSubmissionDone(true);
      return;
    }

    if (!localAnswerResult) {
      setSelectedOptionId(null);
      setSubmissionDone(false);
      attemptStartedAtRef.current = Date.now();
    }
  }, [studentProblem, localAnswerResult, retryMode]);

  const autoRetryStarted=useRef(false);
  useEffect(()=>{
    if(searchParams.get('retry')!=='1'||!studentProblem?.CanRetry||!studentProblem.IsInErrorNotebook||studentProblem.IsSolved||autoRetryStarted.current)return;
    autoRetryStarted.current=true;
    setRetryMode(true);
    setSubmissionDone(false);
    setLocalAnswerResult(null);
    setSelectedOptionId(null);
    setActiveTab("question");
    attemptStartedAtRef.current=Date.now();
  },[searchParams,studentProblem]);
  // Resume the first unanswered question after this step, never revisit
  // already completed items from a resumed session. Questions remain fixed
  // for the UTC day and stage.
  const nextChallengeIndex = inDailyChallenge && dailyChallenge
    ? dailyChallenge.Problems.findIndex((item, index) =>
        index > challengeIndex && !item.IsAnswered)
    : -1;
  const nextChallengeProblem = nextChallengeIndex >= 0
    ? dailyChallenge?.Problems[nextChallengeIndex] : undefined;
  const warmProblemId = nextPractice?.Id ?? nextChallengeProblem?.Id;
  useEffect(()=>{
    // Only warm one server-selected successor; never prefetch a locked category.
    // RTK Query deduplicates this with the eventual detail request. The route
    // still revalidates before enabling answer submission.
    if(!isAuthenticated||user?.Role!=='Student'||!studentProblem||!warmProblemId||warmProblemId===problemId||nextQuery.isFetching||isFetching)return;
    const warmViewerKey=JSON.stringify([user.Id,user.Role,user.CurrentStageId,user.SubscriptionType,nextPractice?trackId:0]);
    dispatch(problemsApi.util.prefetch('getProblem',{Id:warmProblemId,locale,viewerKey:warmViewerKey},{ifOlderThan:15}));
  },[dispatch,isAuthenticated,user?.Role,user?.Id,user?.CurrentStageId,user?.SubscriptionType,studentProblem?.Id,warmProblemId,problemId,locale,nextQuery.isFetching,isFetching,nextPractice?.Id,trackId]);
  const nextChallengeUrl = nextChallengeProblem
    ? '/dashboard/problems/' + nextChallengeProblem.Id +
      '?daily=' + challengeDate + '&stageId=' + challengeStageId +
      '&step=' + nextChallengeIndex
    : '/dashboard/daily-challenge';

  // Students must have time to read the mathematical rule and explanation.
  // Auto-advance remains enabled by default and can be paused per question.
  useEffect(() => {
    if (!localAnswerResult?.IsCorrect || !inDailyChallenge || !dailyChallenge ||
        pauseChallengeAdvance || resultDialog || celebrate) return;
    const timer = window.setTimeout(() => router.replace(nextChallengeUrl), 8000);
    return () => window.clearTimeout(timer);
  }, [localAnswerResult, inDailyChallenge, dailyChallenge, pauseChallengeAdvance,
    nextChallengeUrl, router, resultDialog, celebrate]);

  const problemData = useMemo(() => {
    if (!problem) {
      return null;
    }

    if (isAdminProblem(problem)) {
      return {
        title: locale === "ar" ? problem.TitleAr : problem.TitleEn,
        questionText:
          locale === "ar" ? problem.QuestionTextAr : problem.QuestionTextEn,
        categoryId: problem.CategoryId,
        categoryName: problem.CategoryName || "",
        stageId: problem.StageId,
        stageName: problem.StageName || "",
        points: problem.Points,
      };
    }

    return {
      title: problem.Title,
      questionText: problem.QuestionText,
      categoryId: problem.CategoryId,
      categoryName: problem.CategoryName,
      stageId: problem.StageId,
      stageName: problem.StageName,
      points: "Points" in problem ? problem.Points : 0,
    };
  }, [problem, locale]);

  const hasAttempted =
    !!studentProblem &&
    (studentProblem.HasAttempted || submissionDone || !!localAnswerResult);

  const showResult = hasAttempted && !retryMode;

  const effectiveSelectedOptionId = retryMode
    ? selectedOptionId
    : (localAnswerResult?.SelectedOptionId ??
      selectedOptionId ??
      studentProblem?.SelectedOptionId ??
      null);

  const isCorrect =
    localAnswerResult?.IsCorrect ??
    studentProblem?.WasCorrect ??
    studentProblem?.IsSolved ??
    false;

  const effectiveCorrectOptionId =
    showResult && isCorrect
      ? (localAnswerResult?.CorrectOptionId ??
        studentProblem?.CorrectOptionId ??
        null)
      : null;

  const canRetry = localAnswerResult?.CanRetry ?? studentProblem?.CanRetry ?? false;
  const hints=hintData?.ProblemId===problemId?hintData:null;
  async function showNextHint(){
    if(hintBusy||isSubmitting||!studentProblem||studentProblem.IsSolved||!entitlement?.IsPremium||isCorrect)return;
    setHintError(false);
    try{const value=await revealHint({problemId,Level:(hints?.RevealedCount??0)+1,locale,scope:studentProblem.PracticeScopeId,cycle:studentProblem.PracticeCycleVersion}).unwrap();setHintData(value);}
    catch{setHintError(true);}
  }
  const canAnswer =
    isAuthenticated &&
    !isFetching &&
    !!studentProblem &&
    (!hasAttempted || (retryMode && canRetry));

  const currentMastery =
    localAnswerResult?.MasteryStatus ??
    studentProblem?.MasteryStatus ??
    "New";

  const isInErrorNotebook =
    localAnswerResult?.IsInErrorNotebook ??
    studentProblem?.IsInErrorNotebook ??
    false;

  const solutionText = useMemo(() => {
    if (retryMode) {
      return null;
    }

    if (adminProblem) {
      return locale === "ar"
        ? adminProblem.DetailedSolutionAr
        : adminProblem.DetailedSolutionEn;
    }

    if (!isCorrect) {
      return null;
    }

    if (localAnswerResult?.DetailedSolution) {
      return localAnswerResult.DetailedSolution;
    }

    return studentProblem?.DetailedSolution ?? null;
  }, [
    localAnswerResult,
    studentProblem,
    adminProblem,
    locale,
    retryMode,
    isCorrect,
  ]);

  const youtubeUrl = useMemo(() => {
    if (retryMode || (!adminProblem && !isCorrect)) {
      return null;
    }

    const value =
      localAnswerResult?.YoutubeSolutionUrl ||
      studentProblem?.YoutubeSolutionUrl ||
      adminProblem?.YoutubeSolutionUrl;

    if (!value || !getYouTubeVideoId(value)) {
      return null;
    }

    return value;
  }, [localAnswerResult, studentProblem, adminProblem, retryMode, isCorrect]);

  const structuredSolution = isCorrect && !retryMode
    ? localAnswerResult?.SolutionStructure ?? studentProblem?.SolutionStructure : null;
  const showSolutionSection = !!adminProblem && !!solutionText;
  const showVideoTab = !!youtubeUrl && !!adminProblem;
  const isFavorite =
    studentProblem?.IsFavorite ?? false;

  function getMasteryLabel(status: MasteryStatus) {
    return t(`problem.mastery.${status}`);
  }

  async function handleFavorite() {
    if (!problem || !studentProblem || favoriteBusy) {
      return;
    }
    setFavoriteBusy(true);
    try {
      const confirmed = await toggleFavorite({
        ProblemId: problem.Id,
        IsFavorite: !isFavorite,
      }).unwrap();
      dispatch(problemsApi.util.updateQueryData("getProblem",{Id:problemId,locale,viewerKey},draft=>{
        if(isStudentProblem(draft))draft.IsFavorite=confirmed.IsFavorite;
      }));
    } catch (favoriteError) {
      console.error("Failed to update favorite:", favoriteError);
    } finally {setFavoriteBusy(false);}
  }

  function handleStartRetry() {
    if (!canRetry) return;
    setResultDialog(false);
    setHintError(false);
    setRetryMode(true);
    setSubmissionDone(false);
    setLocalAnswerResult(null);
    setSelectedOptionId(null);
    setSubmitError("");
    setActiveTab("question");
    attemptStartedAtRef.current = Date.now();

    window.setTimeout(() => {
      questionCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 50);
  }

  function handleCancelRetry() {
    setRetryMode(false);
    setSubmissionDone(true);
    setLocalAnswerResult(null);
    setSelectedOptionId(studentProblem?.SelectedOptionId ?? null);
    setSubmitError("");
  }

  async function handleSubmit() {
    if (
      !studentProblem ||
      !canAnswer ||
      isSubmitting ||
      submissionGate.current ||
      effectiveSelectedOptionId === null
    ) {
      return;
    }

    submissionGate.current = true;
    setSubmitError("");
    const owner=exportOwner.current;
    celebrationSound.prepare();

    try {
      const result = await submitAnswer({
        ProblemId: studentProblem.Id,
        PracticeScopeId:studentProblem.PracticeScopeId,
        PracticeCycleVersion:studentProblem.PracticeCycleVersion,
        SelectedOptionId: effectiveSelectedOptionId,
        TimeSpentSeconds: Math.max(
          0,
          Math.floor((Date.now() - attemptStartedAtRef.current) / 1000),
        ),
      }).unwrap();

      if(exportOwner.current!==owner){celebrationSound.finish(null);return;}
      celebrationSound.finish(result.IsCorrect?'answer':null);
      setLocalAnswerResult(result);
      const shouldCelebrate=result.IsCorrect&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setCelebrate(shouldCelebrate);
      setResultDialog(!shouldCelebrate);
      setHintError(false);
      setSelectedOptionId(result.SelectedOptionId);
      setSubmissionDone(true);
      setRetryMode(false);
      // submitAnswer already invalidates the problem and track queries on success.
      // Do not queue a duplicate refresh or block the confirmed result on it.

    } catch (submitFailure) {
      celebrationSound.finish(null);
      if(exportOwner.current!==owner)return;
      const normalized = submitFailure as {
        status?: number | string;
        data?: { Message?: string; message?: string };
      };
      if(normalized.status===409&&["PracticeScopeChanged","PracticeCycleChanged"].includes(normalized.data?.Message??normalized.data?.message??"")){
        setSelectedOptionId(null);
        setLocalAnswerResult(null);
        setSubmissionDone(false);
        setRetryMode(false);
        setActiveTab("question");
        setSubmitError(pickLocaleText(
          locale,
          "تغيّر مسار التدريب. حدّثنا المسألة؛ اختر الإجابة من جديد.",
          "Your practice scope changed. We refreshed the question; choose your answer again.",
          "Je oefentraject is gewijzigd. We hebben de opgave vernieuwd; kies je antwoord opnieuw.",
        ));
        await refetchProblem();
        return;
      }
      const message = normalized.data?.Message ?? normalized.data?.message ?? "";
      const finalizedConflict = normalized.status === 409 &&
        ["AlreadySolvedResetTopicOrStage", "ProblemNotAvailableForReview"].includes(message);
      const uncertainResponse = ["FETCH_ERROR", "TIMEOUT_ERROR", "PARSING_ERROR"].includes(String(normalized.status)) ||
        (typeof normalized.status === "number" && normalized.status >= 500);
      if (finalizedConflict || uncertainResponse) {
        // A write may already be committed. Read the authoritative state;
        // never replay an answer automatically or award local points.
        try {
          const fresh = await refetchProblem().unwrap();
          if (exportOwner.current !== owner) return;
          if (isStudentProblem(fresh) && fresh.Id === studentProblem.Id &&
              fresh.PracticeScopeId === studentProblem.PracticeScopeId &&
              fresh.PracticeCycleVersion === studentProblem.PracticeCycleVersion &&
              fresh.HasAttempted && (fresh.AttemptCount > studentProblem.AttemptCount ||
                (finalizedConflict && !fresh.CanRetry))) {
            setLocalAnswerResult(null);
            setSelectedOptionId(fresh.SelectedOptionId ?? null);
            setSubmissionDone(true);
            setRetryMode(false);
            setHintError(false);
            setResultDialog(true);
            if (scopedPractice) void nextQuery.refetch();
            return;
          }
        } catch {
          // Keep the original failure visible if reconciliation also fails.
        }
        if (exportOwner.current !== owner) return;
      }
      setSubmitError(
        normalized.data?.Message || normalized.data?.message ||
        (normalized.status === 429
          ? isArabic
            ? "طلبات كثيرة خلال وقت قصير. حاول مرة أخرى بعد قليل."
            : "Too many requests. Please try again shortly."
          : t("common.error")),
      );
    } finally {
      submissionGate.current = false;
    }
  }

  function getOptionState(option: OptionForStudent): OptionState {
    const isSelected = effectiveSelectedOptionId === option.Id;

    if (!showResult) {
      return isSelected ? "selected" : "idle";
    }

    if (effectiveCorrectOptionId === option.Id) {
      return "correct";
    }

    if (isSelected && !isCorrect) {
      return "wrong";
    }

    if (isSelected && isCorrect) {
      return "correct";
    }

    return "idle";
  }
  if (isLoading) {
    return (
      <div className="container mx-auto animate-pulse px-4 py-8 md:px-16 lg:px-24">
        <p role="status" className="mb-4 text-center">{pickLocaleText(locale, 'جارٍ تجهيز المسألة…', 'Preparing the problem…', 'Opgave voorbereiden…')}</p>
        <div className="mb-8 h-6 w-48 rounded bg-muted" />
        <div className="mb-4 h-10 w-3/4 rounded bg-muted" />
        <div className="mb-8 flex gap-2">
          <div className="h-6 w-16 rounded-full bg-muted" />
          <div className="h-6 w-24 rounded-full bg-muted" />
        </div>
        <div className="h-40 rounded-xl bg-muted" />
      </div>
    );
  }

  if (error || !problem || !problemData) {
    return (
      <div className="container mx-auto px-4 py-8 text-center md:px-16 lg:px-24">
        <XCircle className="mx-auto mb-4 h-12 w-12 text-destructive/70" />
        <p className="mb-4 text-lg text-muted-foreground">
          {t("errors.problemNotFound")}
        </p>
        <Link
          href={fromTrack ? trackBackUrl : learnerWorkspace ? "/dashboard/problems" : "/problems"}
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          <DirectionalArrow direction="back" />
          {t("problem.backToProblems")}
        </Link>
      </div>
    );
  }

  const {
    questionText,
    categoryId,
    categoryName,
    stageId,
    stageName,
    points,
  } = problemData;
  const stageAccent = getStageAccent({ Id: stageId, Name: stageName });
  const presentation=learnerWorkspace&&!selectedTrack.isError&&studentProblem?.PracticeScopeId===trackId?journeyPresentation(selectedTrack.currentData,stageId??undefined,trackId):'standard';
  const early=presentation==='early';
  if (isAuthenticated && user?.Role === "Student" &&
      (user.CurrentStageId == null || stageId !== user.CurrentStageId)) {
    return <StudentStageAccessNotice selectedStageId={user.CurrentStageId} requestedStageId={stageId} />;
  }

  const hintPanel=studentProblem&&!isCorrect&&!studentProblem.IsSolved&&entitlement?(
<section data-problem-hints className="mb-5 space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <h2 className="font-semibold">{pickLocaleText(locale, 'تلميحات تساعدك على الحل', 'Hints to help you solve', 'Hints om je te helpen')}</h2>
          {!entitlement?.IsPremium ? <LockedPremiumDialog><button type="button" className="flex items-center gap-2 mw-button-standard mw-button-secondary border px-4 py-3 text-sm font-semibold"><Lock className="h-4 w-4"/>{pickLocaleText(locale,'تلميحات Premium','Premium hints','Premium-hints')}</button></LockedPremiumDialog> : <>
            {hints?.Available===false&&<p className="text-sm text-muted-foreground">{pickLocaleText(locale,'لا توجد تلميحات لهذه المسألة بعد.','Hints are not yet available for this problem.','Er zijn nog geen hints beschikbaar voor deze opgave.')}</p>}
            {hints?.Hints.map(h=><div key={h.Level} className="rounded-xl border bg-background p-3"><p className="mb-1 text-sm font-semibold">{pickLocaleText(locale,'التلميح','Hint','Hint')} {h.Level}</p><RichText text={h.Text} isArabic={isArabic} className="text-sm leading-relaxed"/></div>)}
            {hints?.Available!==false&&(hints?.RevealedCount??0)<(hints?.HintCount??2)&&<button type="button" data-reveal-hint disabled={hintBusy||isSubmitting} onClick={()=>void showNextHint()} className="inline-flex min-h-11 items-center gap-2 mw-button-standard mw-button-semantic border border-amber-300 bg-amber-100 px-4 text-sm font-bold text-amber-900 disabled:opacity-50 dark:bg-amber-950 dark:text-amber-200"><Lightbulb className="h-4 w-4"/>{hintBusy?pickLocaleText(locale,'جارٍ التحميل…','Loading…','Laden…'):pickLocaleText(locale,'عرض التلميح','Reveal hint','Hint tonen')+' '+((hints?.RevealedCount??0)+1)}</button>}
            {hintError&&<p role="alert" className="text-sm text-destructive">{pickLocaleText(locale,'تعذّر عرض التلميح. حاول مجدداً.','Could not reveal hint. Please retry.','Kan de hint niet tonen. Probeer het opnieuw.')}</p>}
          </>}
          <p className="text-xs text-muted-foreground">{pickLocaleText(locale,'الإجابة وطريقة الحل تظهران بعد الحل الصحيح لجميع الطلاب.','The answer and solution appear after a correct solve for all learners.','Het antwoord en de uitwerking verschijnen na een goed antwoord voor alle leerlingen.')}</p>
        </section>
  ):null;
  return (
    <div data-problem-studio={learnerWorkspace ? "student" : undefined} data-solve-presentation={learnerWorkspace?presentation:undefined} className={learnerWorkspace ? studio.workspace : "container mx-auto px-4 py-8 md:px-16 lg:px-24"} style={learnerWorkspace ? { "--problem-stage-accent": stageAccent } as React.CSSProperties : undefined}>{fileProgress.modal}
      <Breadcrumbs
        surface
        className="mb-6"
        items={[
          { label: learnerWorkspace ? pickLocaleText(locale, "الرئيسية", "Home", "Home") : t("nav.home"), href: learnerWorkspace ? "/dashboard" : "/" },
          ...(inDailyChallenge ? [{label:pickLocaleText(locale,"تحدي اليوم","Daily challenge","Dagelijkse uitdaging"),href:"/dashboard/daily-challenge"}] : [{ label: learnerWorkspace ? pickLocaleText(locale, "الفئات", "Topics", "Onderwerpen") : t("nav.stages"), href: learnerWorkspace ? "/dashboard/categories" : "/stages" }]),
          ...(!inDailyChallenge && stageName && !fromTrack
            ? [
                {
                  label: stageName,
                  href: fromTrack ? trackBackUrl : `${learnerWorkspace ? "/dashboard" : ""}/problems?stageId=${stageId}`,
                },
              ]
            : []),
          ...(!inDailyChallenge && categoryName
            ? [
                {
                  label: categoryName,
                  href: fromTrack ? trackBackUrl : `${learnerWorkspace ? "/dashboard" : ""}/problems?stageId=${stageId}&categoryId=${categoryId}`,
                },
              ]
            : []),
          {
            label: pickLocaleText(locale, 'المسألة', 'Problem', 'Opgave'),
            truncate: true,
          },
        ]}
      />

      <div className={learnerWorkspace ? studio.context : "mb-5 flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card p-3 sm:p-4"}>
        <div className="min-w-0 flex-1">
          <h1 className={learnerWorkspace ? studio.problemTitle : "sr-only"}>{pickLocaleText(locale,'حل المسألة','Solve the problem','Los de opgave op')}</h1>

          <div
            className="flex min-w-0 flex-wrap items-center justify-start gap-2"
          >
            {points > 0 && (
              <span className="inline-flex items-center gap-1.5 font-bold mw-points-chip mw-reward">
                <Star className="h-4 w-4 fill-reward-gold-bright mw-reward-icon" />
                <span className="font-semibold mw-point-value">{points}</span>
              </span>
            )}

            {stageName && (
              <Badge className="gap-1.5 border bg-background/80" style={{ borderColor: `${stageAccent}34`, color: stageAccent }}>
                <StageIconBadge
                  stage={{ Id: stageId, Name: stageName }}
                  size="xs"
                  className="border-0 bg-background/30 shadow-none"
                />
                {stageName}
              </Badge>
            )}

            {categoryName && <Badge variant="secondary" style={{ borderColor: `${stageAccent}34`, backgroundColor: `${stageAccent}0E`, color: stageAccent }}>{categoryName}</Badge>}

            {studentProblem?.HasAttempted && (
              <Badge variant="outline" className="gap-1">
                <Target className="h-3.5 w-3.5" />
                {getMasteryLabel(currentMastery)}
              </Badge>
            )}
          </div>
        </div>

        {isAuthenticated && studentProblem && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFavorite}
            disabled={favoriteBusy}
            aria-label={
              isFavorite
                ? t("favorites.removeFromFavorites")
                : t("favorites.addToFavorites")
            }
            aria-pressed={isFavorite}
            className="h-11 w-11 shrink-0 rounded-full border border-red-500/35 text-red-500 hover:bg-red-500/10 hover:text-red-600"
          >
            <Heart
              className={`h-6 w-6 transition-transform ${
                isFavorite ? "scale-110 fill-current" : ""
              }`}
            />
          </Button>
        )}
      </div>

      {retryMode && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-primary">
              {t("problem.trainingModeTitle")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("problem.trainingModeDescription")}
            </p>
          </div>
          <Button variant="outline" onClick={handleCancelRetry}>
            {t("common.cancel")}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8">
        <div
          ref={questionCardRef}
          className={learnerWorkspace ? studio.question : "brand-surface math-card scroll-mt-20 overflow-hidden rounded-2xl"}
        >
          {showVideoTab && (
            <div className="flex border-b">
              <button
                type="button"
                onClick={() => setActiveTab("question")}
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === "question"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                {t("problem.question")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("video")}
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === "video"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <PlayCircle className="h-4 w-4" />
                {t("problem.videoSolution")}
              </button>
            </div>
          )}

          {activeTab === "question" && (
            <div className={learnerWorkspace ? studio.questionBody : "p-6"}>
              {learnerWorkspace && <div className={studio.statementRail} aria-hidden="true"><span className={studio.kicker}>{pickLocaleText(locale, "مساحة الحل", "SOLUTION STUDIO", "OPLOSSINGSSTUDIO")}</span><span>{pickLocaleText(locale,'نص المسألة','Problem statement','Opgave')}</span></div>}
              <RichText
                text={questionText}
                isArabic={isArabic}
                className={learnerWorkspace ? studio.statement : "mb-6 text-lg"}
              />
              {diagram && <GeometryDiagram scene={diagram} locale={locale} />}
              {isAuthenticated && studentProblem && <OriginalProblemVisual value={studentProblem.QuestionVisual} problemId={problemId} scope="question" locale={locale} />}

              {!isAuthenticated && isPublicProblem(problem) && (
                <div className="border-t py-8 text-center">
                  <Lock className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="mb-4 text-muted-foreground">
                    {t("problem.loginToSolve")}
                  </p>
                  <Button asChild>
                    <Link href={`/login?returnTo=${encodeURIComponent(`/problems/${problemId}`)}`}>{t("nav.login")}</Link>
                  </Button>
                </div>
              )}

              {studentProblem && (
                <div className="relative" aria-busy={isSubmitting}>
                  <div aria-live="polite" aria-atomic="true">
                    {isSubmitting && (
                      <div
                        role="status"
                        className="math-equation-chip mb-5 flex items-center gap-3 rounded-xl border-brand-primary/20 bg-primary/5 p-4 text-foreground shadow-sm"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold">
                            {t("problem.checkingAnswer")}
                          </p>
                          <p className="mt-0.5 text-sm opacity-80">
                            {t("problem.checkingAnswerHint")}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className={learnerWorkspace ? studio.optionList : "mb-6 space-y-3"} data-problem-options={learnerWorkspace ? "" : undefined} role={canAnswer ? "radiogroup" : "group"} aria-label={pickLocaleText(locale, "خيارات الإجابة", "Answer options", "Antwoordopties")}>
                    {studentProblem.Options.map((option) => {
                      const optionState = getOptionState(option);
                      const isOptionDisabled = !canAnswer || isSubmitting;

                      return (
                        <label
                          key={option.Id}
                          data-option-state={learnerWorkspace ? optionState : undefined}
                          className={`${learnerWorkspace ? studio.option : "flex items-start gap-3 rounded-xl border p-4 transition-all"} ${
                            optionState === "correct"
                              ? "border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-900/20"
                              : optionState === "wrong"
                                ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-900/20"
                                : optionState === "selected"
                                  ? "border-primary bg-primary/5"
                                  : "hover:border-primary/50"
                          } ${
                            isOptionDisabled
                              ? "cursor-default opacity-90"
                              : "cursor-pointer"
                          }`}
                        >
                          {canAnswer && (
                            <input
                              type="radio"
                              name="option"
                              value={option.Id}
                              checked={effectiveSelectedOptionId === option.Id}
                              onChange={() => setSelectedOptionId(option.Id)}
                              disabled={isOptionDisabled}
                              className="mt-1.5 accent-primary disabled:opacity-50"
                            />
                          )}

                          {optionState === "correct" && (
                            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                          )}
                          {optionState === "wrong" && (
                            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                          )}

                          <div className={learnerWorkspace ? studio.optionContent : "min-w-0 flex-1"}>
                            <LatexPreview
                              latex={option.LatexCode}
                              className={learnerWorkspace ? "" : "mt-1"}
                            />
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {submitError && (
                    <div role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                      {submitError}
                    </div>
                  )}

                  {learnerWorkspace&&canAnswer&&hintPanel}
                  {canAnswer && (
                    <div className={learnerWorkspace ? studio.submitBar : "flex justify-end"}>
                      {learnerWorkspace && <p className={studio.answerHint}>{early?pickLocaleText(locale,'اختر الإجابة الصحيحة','Choose the correct answer','Kies het juiste antwoord'):pickLocaleText(locale, "اختر إجابة واحدة ثم أرسلها للتحقق.", "Choose one answer, then submit it for checking.", "Kies één antwoord en dien het in ter controle.")}</p>}
                      <div className="flex flex-wrap items-center justify-end gap-2">
                      <CelebrationSoundToggle ar={isArabic} enabled={celebrationSound.enabled} onToggle={celebrationSound.toggle} disabled={isSubmitting}/>
                      <Button
                        data-answer-submit
                        onClick={handleSubmit}
                        disabled={
                          isSubmitting ||
                          effectiveSelectedOptionId === null
                        }
                        className="gap-2 transition-all"
                        size="lg"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {t("problem.checkingAnswer")}
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4 rtl:rotate-180" />
                            {retryMode
                              ? t("problem.submitTrainingAttempt")
                              : early?pickLocaleText(locale,'تحقق من إجابتي','Check my answer','Controleer mijn antwoord'):t("problem.submit")}
                          </>
                        )}
                      </Button>
                      </div>
                    </div>
                  )}

                  {showResult && !resultDialog && !celebrate && <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button variant="outline" onClick={()=>setResultDialog(true)}>{isCorrect?pickLocaleText(locale,'عرض الحل والنتيجة','View result and solution','Resultaat en uitwerking bekijken'):pickLocaleText(locale,'التلميحات وإعادة المحاولة','Hints and retry','Hints en opnieuw proberen')}</Button>
                    {!isCorrect&&canRetry&&<button type="button" className="inline-flex min-h-11 items-center gap-2 mw-button-standard mw-button-semantic bg-amber-100 px-3 font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200" onClick={handleStartRetry}><RotateCcw className="h-4 w-4"/>{t("problem.tryAgain")}</button>}
                    {!inDailyChallenge&&scopedPractice&&nextAction}
                    {!inDailyChallenge&&scopedPractice&&nextQuery.isError&&<Button variant="outline" onClick={()=>void nextQuery.refetch()}>{pickLocaleText(locale,'إعادة تحميل المسألة التالية','Retry loading the next problem','Volgende opgave opnieuw laden')}</Button>}
                    {inDailyChallenge&&isCorrect&&<Link href={nextChallengeUrl} className="inline-flex min-h-11 items-center mw-button-primary mw-button-standard px-4 font-bold text-primary-foreground">{nextChallengeProblem?pickLocaleText(locale,'السؤال التالي','Next question','Volgende vraag'):pickLocaleText(locale,'إنهاء التحدي','Finish challenge','Uitdaging voltooien')}</Link>}
                  </div>}
                  {celebrate&&typeof document!=='undefined'&&createPortal(<div aria-hidden="true" data-answer-celebration className="mw-answer-celebration pointer-events-none fixed inset-0 z-[90] grid place-items-center p-4"><div className="mw-answer-celebration-panel"><CelebrationSeal kind="answer" ar={isArabic}/><p className="text-center text-xl font-black">{pickLocaleText(locale,'أحسنت! إجابة صحيحة','Well done! Correct answer','Goed gedaan! Juist antwoord')}</p>{(localAnswerResult?.PointsEarned??0)>0&&<p data-celebration-points className="mt-2 text-center font-bold mw-reward"><bdi>+{localAnswerResult?.PointsEarned}</bdi> {pickLocaleText(locale,'نقاط مكتسبة','points earned','punten verdiend')}</p>}</div></div>,document.body)}
                  {showResult && <Dialog open={resultDialog} onOpenChange={open=>{setResultDialog(open);if(!open){setRequestedNext(null);setCelebrate(false);setHintError(false);}}}>
                    <DialogContent className="w-[calc(100%-1.5rem)] max-w-3xl min-w-0 gap-3 p-4 sm:p-6" onOpenAutoFocus={event=>{event.preventDefault(); const el=document.querySelector<HTMLElement>('[data-answer-dialog-heading]');el?.focus({preventScroll:true});}}>
                      <DialogTitle tabIndex={-1} data-answer-dialog-heading className={`pe-8 leading-normal ${learnerWorkspace ? studio.resultHeading : ""}`}>{isCorrect?pickLocaleText(locale,'أحسنت! إجابة صحيحة','Well done! Correct answer','Goed gedaan! Juist antwoord'):pickLocaleText(locale,'حاول مرة أخرى','Try again','Probeer het opnieuw')}</DialogTitle>
                      <DialogDescription>{isCorrect?pickLocaleText(locale,'راجع طريقة الحل ثم تابع التعلم.','Review the solution and keep learning.','Bekijk de uitwerking en ga verder met oefenen.'):pickLocaleText(locale,'اطلب تلميحاً إذا احتجت للمساعدة.','Request a hint if you need help.','Vraag een hint aan als je hulp nodig hebt.')}</DialogDescription>
                    <div
                      role="status"
                      aria-live="polite"
                      aria-atomic="true"
                      className={`mt-2 rounded-xl border p-3 sm:p-4 ${
                        isCorrect
                          ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20"
                          : "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20"
                      }`}
                    >
                      {!isCorrect && (
                        <p className="mt-2 text-sm leading-relaxed text-red-700 dark:text-red-300">
                          {t("problem.retryWithoutReveal")}
                        </p>
                      )}

                      {localAnswerResult && (
                        <div className="mt-4 flex flex-wrap gap-2 text-sm">

                          <Badge variant="secondary">
                            {formatDuration(
                              localAnswerResult.AttemptTimeSeconds,
                              t("common.noData"),
                              t("problem.minutesShort"),
                              t("problem.secondsShort"),
                            )}
                          </Badge>
                          {localAnswerResult.PointsEarned > 0 && (
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold mw-reward">
                              <Star className="h-4 w-4 fill-current mw-reward-icon" aria-hidden="true" /><span className="mw-point-value">+{localAnswerResult.PointsEarned}</span>{" "}
                              {pickLocaleText(locale,'نقاط مكتسبة','points earned','punten verdiend')}
                            </span>
                          )}
                        </div>
                      )}

                      {isCorrect && <div className="mt-3 min-w-0 space-y-2 rounded-xl border bg-card p-3">
                        <h3 className="font-bold">{pickLocaleText(locale,'السؤال','Question','Opgave')}</h3>
                        <RichText text={questionText} isArabic={isArabic}/>
                        {isAuthenticated && studentProblem && <OriginalProblemVisual value={studentProblem.QuestionVisual} problemId={problemId} scope="question" locale={locale} />}
                        <h3 className="font-bold text-green-700 dark:text-green-300">{t("problem.solution")}</h3>
                        {isAuthenticated && studentProblem && isCorrect && !retryMode && <OriginalProblemVisual value={localAnswerResult ? localAnswerResult.SolutionVisual : studentProblem.SolutionVisual} problemId={problemId} scope="solution" locale={locale} />}
                        {solutionText ? <RichText text={solutionText} isArabic={isArabic} className="text-sm leading-relaxed"/> : structuredSolution ? <div className="space-y-3">
                          <RichText text={structuredSolution.Idea} isArabic={isArabic}/><LatexPreview latex={structuredSolution.FormulaLatex} block/>
                          <ol className="list-decimal space-y-2 ps-6">{structuredSolution.Steps.map((step,i)=><li key={i}><RichText text={step} isArabic={isArabic}/></li>)}</ol>
                          {([structuredSolution.Substitution,structuredSolution.Result+' '+structuredSolution.Unit,structuredSolution.Verification,structuredSolution.CommonError]).filter(Boolean).map((part,i)=><RichText key={i} text={part} isArabic={isArabic}/>)}
                        </div> : <p className="text-sm text-muted-foreground">{pickLocaleText(locale,'الحل التفصيلي غير متوفر.','Detailed solution unavailable.','Uitgebreide uitwerking niet beschikbaar.')}</p>}
                        {youtubeUrl && <YoutubeEmbed url={youtubeUrl}/>}
                        {entitlement?.IsPremium && <div className="space-y-2 border-t pt-4">
                          <p className="text-sm font-bold">{pickLocaleText(locale,'تحميل السؤال والحل','Download question and solution','Opgave en uitwerking downloaden')}</p>
                          <div className="grid grid-cols-2 gap-2"><button type="button" className="flex min-h-12 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#991B1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50" disabled={exporting} onClick={()=>void downloadProblem('pdf')}><FileDown className="h-5 w-5"/>PDF</button><button type="button" className="flex min-h-12 items-center justify-center gap-2 mw-button-standard mw-button-semantic bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50" disabled={exporting} onClick={()=>void downloadProblem('docx')}><FileText className="h-5 w-5"/>Word</button></div>
                          {exporting&&<p role="status" className="text-sm text-muted-foreground">{pickLocaleText(locale,'جاري تجهيز الملف…','Preparing document…','Document voorbereiden…')}</p>}
                          {exportError&&<p role="alert" className="text-sm text-destructive">{pickLocaleText(locale,'تعذّر تجهيز الملف. تأكد من الاشتراك والاتصال وحاول مجدداً.','Could not prepare the document. Check your access and connection, then retry.','Kan het document niet voorbereiden. Controleer je toegang en verbinding en probeer het opnieuw.')}</p>}
                        </div>}
                      </div>}
                      {!isCorrect&&hintPanel}

                      {inDailyChallenge && (
                        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-primary">
                              {pickLocaleText(
                                locale,
                                'تحدي اليوم · السؤال ' + (challengeIndex + 1) + ' من ' + dailyChallenge?.Total,
                                'Daily challenge · Question ' + (challengeIndex + 1) + ' of ' + dailyChallenge?.Total,
                                'Dagelijkse uitdaging · Vraag ' + (challengeIndex + 1) + ' van ' + dailyChallenge?.Total,
                              )}
                            </p>
                            {localAnswerResult?.IsCorrect && (
                              <p role="status" className="mt-1 text-xs text-muted-foreground">
                                {pauseChallengeAdvance
                                  ? pickLocaleText(
                                      locale,
                                      'تم إيقاف الانتقال التلقائي حتى تنتهي من قراءة طريقة الحل.',
                                      'Automatic advance paused while you review the solution.',
                                      'Automatisch doorgaan is gepauzeerd terwijl je de uitwerking bekijkt.',
                                    )
                                  : pickLocaleText(
                                      locale,
                                      'الانتقال التلقائي بعد 8 ثوانٍ من إغلاق نافذة الحل.',
                                      'Automatic advance 8 seconds after closing the solution dialog.',
                                      'Gaat automatisch door 8 seconden na het sluiten van het uitwerkingsvenster.',
                                    )}
                              </p>
                            )}
                          </div>
                          {localAnswerResult?.IsCorrect && !pauseChallengeAdvance &&
                            <button type="button" onClick={() => setPauseChallengeAdvance(true)}
                              className="min-h-10 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold">
                              {pickLocaleText(locale, 'أحتاج وقتاً للحل', 'Give me time to review', 'Geef me tijd om te lezen')}
                            </button>}
                          {isCorrect && <Link href={nextChallengeUrl}
                            className="inline-flex min-h-10 items-center gap-1 mw-button-primary mw-button-standard px-4 py-2 text-sm font-bold text-primary-foreground">
                            {nextChallengeProblem
                              ? pickLocaleText(locale, 'السؤال التالي', 'Next question', 'Volgende vraag')
                              : pickLocaleText(locale, 'إنهاء التحدي', 'Finish challenge', 'Uitdaging voltooien')}
                            <DirectionalArrow direction="forward" className="h-4 w-4" />
                          </Link>}
                        </div>
                      )}
                      {!inDailyChallenge && scopedPractice && !retryMode && <div className="mt-4">
                        {nextQuery.isError && <Button className="mb-2 w-full" variant="outline" onClick={()=>void nextQuery.refetch()}>{pickLocaleText(locale,'إعادة تحميل المسألة التالية','Retry loading the next problem','Volgende opgave opnieuw laden')}</Button>}
                        {nextAction}
                        {!nextQuery.isFetching && !nextQuery.isError && nextQuery.currentData?.HasNext===false && <p role="status" className="mt-2 text-sm text-muted-foreground">{pickLocaleText(locale,'لا توجد مسائل أخرى غير محلولة ومتاحة في هذه الفئة.','No other available unsolved problems in this topic.','Geen andere onopgeloste opgaven beschikbaar in dit onderwerp.')}</p>}
                      </div>}
                      {!learnerWorkspace && (<Link
                        href={inDailyChallenge ? '/dashboard/daily-challenge' : fromTrack ? trackBackUrl : categoryId != null
                          ? `${learnerWorkspace ? "/dashboard" : ""}/problems?categoryId=${categoryId}&stageId=${stageId}`
                          : stageId != null
                            ? `${learnerWorkspace ? "/dashboard" : ""}/problems?stageId=${stageId}`
                            : learnerWorkspace ? "/dashboard/problems" : "/problems"}
                        className="mt-5 inline-flex items-center gap-2 mw-button-primary mw-button-standard px-4 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90"
                      >
                        <DirectionalArrow direction="back" />
                        {inDailyChallenge ? pickLocaleText(locale, 'العودة للتحدي', 'Back to challenge', 'Terug naar uitdaging') :
                          t("problem.backToProblems")}
                      </Link>)}


                      {(!isCorrect || isInErrorNotebook) && (!inDailyChallenge || !isCorrect) && (
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          {canRetry && <Button
                            variant="outline"
                            className="gap-2"
                            onClick={handleStartRetry}
                          >
                            <RotateCcw className="h-4 w-4" />
                            {t("problem.tryAgain")}
                          </Button>}

                          {isInErrorNotebook && !inDailyChallenge && (
                            <Link
                              href="/dashboard/error-notebook"
                              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                            >
                              <NotebookTabs className="h-4 w-4" />
                              {t("problem.openErrorNotebook")}
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                    </DialogContent>
                  </Dialog>}

                </div>
              )}

              {adminProblem && (
                <div className="mt-6 space-y-3">
                  {adminProblem.Options.map((option: AdminProblemOption) => (
                    <div
                      key={`${option.Order}-${option.LatexCode}`}
                      className={`flex items-start gap-3 rounded-xl border p-4 ${
                        option.IsCorrect
                          ? "border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-900/20"
                          : ""
                      }`}
                    >
                      {option.IsCorrect && (
                        <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                      )}
                      <LatexPreview latex={option.LatexCode} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "video" && showVideoTab && youtubeUrl && (
            <div className="p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                <PlayCircle className="h-5 w-5" />
                {t("problem.videoSolution")}
              </h3>
              <YoutubeEmbed url={youtubeUrl} />
            </div>
          )}
        </div>

        {adminProblem && (
          <AdminGeometryEditor
            problemId={problemId}
            locale={locale}
            initialScene={diagram}
            onSaved={(scene) => setDiagramOverride({ problemId, scene })}
          />
        )}

        {showSolutionSection && solutionText && (
          <div
            id="solution-section"
            className="scroll-mt-20 animate-in rounded-2xl border border-green-200 bg-green-50/30 p-6 shadow-sm duration-500 fade-in slide-in-from-bottom-4 dark:bg-green-900/10"
          >
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-green-800 dark:text-green-300">
              <CheckCircle className="h-5 w-5" />
              {t("problem.solution")}
            </h3>
            {solutionText ? <RichText text={solutionText} isArabic={isArabic} /> : structuredSolution ? <div className="space-y-4">
              <section><h4 className="font-bold">{pickLocaleText(locale,'الفكرة والقانون','Idea and formula','Idee en formule')}</h4><RichText text={structuredSolution.Idea} isArabic={isArabic}/><LatexPreview latex={structuredSolution.FormulaLatex} block/></section>
              <section><h4 className="font-bold">{pickLocaleText(locale,'خطوات الحل','Solution steps','Oplossingsstappen')}</h4><ol className="list-decimal space-y-2 ps-6">{structuredSolution.Steps.map((step,i)=><li key={i}><RichText text={step} isArabic={isArabic}/></li>)}</ol></section>
              {([[pickLocaleText(locale,'التعويض','Substitution','Substitutie'),structuredSolution.Substitution],[pickLocaleText(locale,'النتيجة والوحدة','Result and unit','Resultaat en eenheid'),structuredSolution.Result+' '+structuredSolution.Unit],[pickLocaleText(locale,'التحقق','Verification','Controle'),structuredSolution.Verification],[pickLocaleText(locale,'الخطأ الشائع','Common error','Veelgemaakte fout'),structuredSolution.CommonError]] as const).map(([label,value])=><section key={label}><h4 className="font-bold">{label}</h4><RichText text={value} isArabic={isArabic}/></section>)}
            </div>:null}
          </div>
        )}

      </div>
    </div>
  );
}
