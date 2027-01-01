'use client';

import { WorkspacePageHeader } from '@/components/ui/WorkspacePageHeader';
import { getStageAccent } from '@/lib/stageVisuals';
import { useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { BookOpen, CheckCircle2, Loader2 } from 'lucide-react';
import { GradeAge } from '@/components/curriculum/TrackViews';
import { DirectionalArrow } from '@/components/ui/DirectionalNavigation';

import { useGetStagesQuery,useGetPublishedTracksQuery,useGetTrackSelectionQuery,useSelectTrackMutation } from '@/store/api/stagesApi';
import {
  useGetLearningStageQuery,
  useGetStudentOnboardingQuery,
  useSetLearningStageMutation,
} from '@/store/api/usersApi';
import { getApiErrorMessage } from '@/lib/authSession';

const labels = {
  ar: {
    eyebrow: 'بداية رحلتك',
    title: 'اختر مرحلتك التعليمية',
    description:
      'سنرتب المسائل والتقدم وفق مرحلتك. يمكنك تغيير الاختيار لاحقًا دون فقدان محاولاتك أو نقاطك.',
    selected: 'المرحلة المختارة',
    save: 'حفظ الاختيار والانتقال للرئيسية',
    change: 'حفظ التغيير والانتقال للرئيسية',
    loading: 'جاري تحميل المراحل التعليمية...',
    submitting: 'جارٍ حفظ اختيارك والانتقال للرئيسية…',
    error: 'تعذر تحميل المراحل التعليمية. حاول تحديث الصفحة.',
    submitError: 'تعذر حفظ المرحلة. حاول مجددًا.',
    choose: 'اختر إحدى المراحل التعليمية للمتابعة',
  },
  nl: {
    eyebrow: 'Jouw leertraject',
    title: 'Kies je onderwijsniveau',
    description: 'We stemmen de opgaven en je voortgang af op dit niveau. Je kunt je keuze later wijzigen zonder pogingen of punten te verliezen.',
    selected: 'Gekozen onderwijsniveau',
    save: 'Keuze opslaan en naar het dashboard',
    change: 'Wijzigingen opslaan en naar het dashboard',
    loading: 'Onderwijsniveaus laden...',
    submitting: 'Je keuze wordt opgeslagen…',
    error: 'De onderwijsniveaus konden niet worden geladen. Vernieuw de pagina.',
    submitError: 'Je keuze kon niet worden opgeslagen. Probeer het opnieuw.',
    choose: 'Kies een onderwijsniveau om verder te gaan',
  },
  en: {
    eyebrow: 'Your learning journey',
    title: 'Choose your learning stage',
    description:
      'We will personalize your problems and progress to this stage. You can change it later without losing attempts or points.',
    selected: 'Selected stage',
    save: 'Save selection and go to dashboard',
    change: 'Save changes and go to dashboard',
    loading: 'Loading stages...',
    submitting: 'Saving your selection and going to the dashboard…',
    error: 'Unable to load stages. Please refresh the page.',
    submitError: 'Could not save your stage. Please try again.',
    choose: 'Select a stage to continue',
  },
};

export default function LearningStagePage() {
  const locale = useLocale();
  const isArabic = locale === 'ar';
  const copy = isArabic ? labels.ar : locale === 'nl' ? labels.nl : labels.en;
  const { data: stages, isLoading: loadingStages, isError: stageError } =
    useGetStagesQuery(locale);
  const {
    data: activeStage,
    isLoading: loadingChoice,
    isError: choiceError,
  } = useGetLearningStageQuery();
  const onboarding=useGetStudentOnboardingQuery(undefined);
  const mandatoryTrack=onboarding.data?.TrackRequired===true;
  const [setLearningStage, { isLoading: saving }] =
    useSetLearningStageMutation();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submissionInFlight = useRef(false);
  const [trackChoice,setTrackChoice]=useState<number|null>(null);
  const [selectTrack,{isLoading:savingTrack}]=useSelectTrackMutation();

  const effectiveId = selectedId ?? activeStage?.StageId ?? null;
  const catalog=useGetPublishedTracksQuery(effectiveId??0,{skip:effectiveId==null,refetchOnMountOrArgChange:true});
  const previous=useGetTrackSelectionQuery(undefined,{refetchOnMountOrArgChange:true});
  const options=catalog.currentData?.Items??[];
  const requiresTrack=mandatoryTrack||catalog.currentData?.Enabled===true;
  const effectiveTrack=options.find(x=>x.Id===(trackChoice??previous.data?.TrackId))?.Id??null;
  const checkingTracks=effectiveId!=null&&(catalog.isLoading||catalog.isFetching||(!catalog.currentData&&!catalog.isError));
  // A 404 from the old API is the only permitted compatibility fallback.
  const catalogUnavailable=catalog.isError&&(mandatoryTrack||(catalog.error as {status?:number})?.status!==404);

  const save = async () => {
    if (effectiveId == null || submissionInFlight.current || saving || savingTrack || checkingTracks || catalogUnavailable || (requiresTrack&&effectiveTrack==null)) {
      return;
    }
    submissionInFlight.current = true;
    setSubmitting(true);
    setError('');
    try {
      if(requiresTrack&&effectiveTrack!=null) {
        const result=await selectTrack({TrackId:effectiveTrack}).unwrap();
        if(result.TrackId!==effectiveTrack||result.StageId!==effectiveId) throw new Error(copy.submitError);
      }
      else {
        const result=await setLearningStage({ StageId: effectiveId }).unwrap();
        if(result.StageId!==effectiveId) throw new Error(copy.submitError);
      }
      // Successful writes invalidate selection and catalog queries. Keep the
      // transition active until the page leaves, even after the mutation settles.
      window.location.assign(`/${locale}/dashboard`);
    } catch (reason) {
      setError(getApiErrorMessage(reason, copy.submitError));
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="container mx-auto min-h-[75vh] max-w-5xl px-4 py-10 md:py-16">
      <div className="brand-surface math-card rounded-3xl p-6 md:p-10">
        <div><WorkspacePageHeader title={copy.title} icon={BookOpen}/>
          <p className="text-muted-foreground">{copy.description}</p>
        </div>

        {submitting ? (
          <div role="status" className="mt-10 flex items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {copy.submitting}
          </div>
        ) : loadingStages || loadingChoice ? (
          <div className="mt-10 flex items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {copy.loading}
          </div>
        ) : stageError || choiceError ? (
          <p role="alert" className="mt-10 text-center text-destructive">
            {copy.error}
          </p>
        ) : (
          <>
            <fieldset className="mt-10 grid gap-4 md:grid-cols-2">
              <legend className="sr-only">{copy.title}</legend>
              {(stages ?? []).map((stage) => {
                const selected = stage.Id === effectiveId;
                return (
                  <button
                    key={stage.Id}
                    type="button"
                    aria-pressed={selected}
                    disabled={saving||savingTrack}
                    data-stage-choice={stage.Id}
                    style={{'--stage-accent':getStageAccent(stage)} as import('react').CSSProperties}
                    onClick={() => {setSelectedId(stage.Id);setTrackChoice(null);}}
                    className={[
                      'flex min-h-28 items-center justify-between gap-4 rounded-2xl border mw-topic-surface p-5 text-start transition-all',
                      selected
                        ? 'ring-1 ring-[var(--stage-accent)]'
                        : '',
                    ].join(' ')}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl mw-topic-action">
                        <BookOpen size={22} />
                      </span>
                      <span className="text-lg font-semibold mw-topic-ink">
                        {isArabic ? stage.NameAr : locale === 'nl' ? (stage.NameNl || stage.NameEn) : stage.NameEn}
                      </span>
                    </div>
                    {selected && (
                      <CheckCircle2
                        aria-label={copy.selected}
                        size={22}
                        className="shrink-0 text-primary"
                      />
                    )}
                  </button>
                );
              })}
            </fieldset>

            {checkingTracks&&<p className="mt-4 text-sm text-muted-foreground" role="status">{isArabic?'جارٍ تحميل الصفوف والمستويات…':locale==='nl'?'Leerjaren en niveaus laden…':'Loading grades and levels…'}</p>}
            {catalogUnavailable&&<p role="alert" className="mt-4 text-sm text-destructive">{isArabic?'تعذّر تحميل المسارات.':locale==='nl'?'Kan leertrajecten niet laden.':'Could not load learning tracks.'} <button className="underline" onClick={()=>void catalog.refetch()}>{isArabic?'إعادة المحاولة':locale==='nl'?'Opnieuw proberen':'Retry'}</button></p>}
            {requiresTrack&&effectiveId!=null&&!checkingTracks&&!catalogUnavailable&&options.length===0&&<p role="alert" className="mt-4 text-sm text-destructive">{isArabic?'لا تتوفر صفوف أو مستويات منشورة لهذه المرحلة حالياً.':locale==='nl'?'Er zijn nog geen gepubliceerde leerjaren of niveaus voor deze fase beschikbaar.':'No published grades or levels are available for this stage yet.'}</p>}
            {requiresTrack&&options.length>0&&<fieldset className="mt-6 space-y-2"><legend className="font-bold">{isArabic?'اختر الصف أو المستوى':locale==='nl'?'Kies leerjaar of niveau':'Choose grade or level'}</legend>
              <div className="grid gap-2 sm:grid-cols-2">{options.map(track=><button type="button" key={track.Id} data-track-choice={track.Id} disabled={saving||savingTrack} aria-pressed={effectiveTrack===track.Id} onClick={()=>setTrackChoice(track.Id)} className={'rounded-xl border p-3 text-start '+(effectiveTrack===track.Id?'border-primary bg-primary/10':'bg-card')}><span className="font-semibold">{isArabic?track.NameAr:locale==='nl'?((track as {NameNl?:string|null}).NameNl||track.NameEn):track.NameEn}</span><GradeAge code={track.Code} ar={isArabic} locale={locale}/><span className="ms-2 text-xs text-muted-foreground">{track.ProblemsCount} {isArabic?'مسألة':locale==='nl'?'opgaven':'problems'}</span>{track.FreeProblemsCount===0&&<span className="block mt-1 text-xs text-muted-foreground">{isArabic?'التدريب لمشتركي Premium':locale==='nl'?'Alleen voor Premium-leden':'Premium practice only'}</span>}</button>)}</div>
            </fieldset>}
            {error && (
              <p role="alert" className="mt-6 text-center text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={save}
                data-stage-save
                disabled={effectiveId == null || saving || savingTrack || checkingTracks || catalogUnavailable || (requiresTrack&&effectiveTrack==null)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving || savingTrack ? <Loader2 size={19} className="animate-spin" /> : <DirectionalArrow direction="forward" size={19} />}
                {activeStage?.HasSelectedStage ? copy.change : copy.save}
              </button>
              {effectiveId == null && (
                <p className="text-sm text-muted-foreground">{copy.choose}</p>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
