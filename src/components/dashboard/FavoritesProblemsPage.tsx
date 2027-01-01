'use client';

import { MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import { PracticeCollectionHeader } from '@/components/dashboard/PracticeCollectionHeader';
import design from '@/components/dashboard/PracticeCollection.module.css';
import { useLocale, useTranslations } from 'next-intl';
import { pickLocaleText } from '@/i18n/text';
import { Link } from '@/i18n/routing';
import { useGetUserProblemPageQuery, useGetLearningStageQuery, useToggleFavoriteMutation } from '@/store/api/usersApi';
import { Pagination } from '@/components/ui/Pagination';
import { ProblemCard } from '@/components/problems/ProblemCard';
import { Button } from '@/components/ui/Button';
import { AlertCircle, Heart } from 'lucide-react';
import { DirectionalArrow } from '@/components/ui/DirectionalNavigation';
import { AnimatedCounter } from '@/components/home/AnimatedCounter';
import { useState, useEffect, useRef } from 'react';

export function FavoritesProblemsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: selectedStage, isLoading: stageLoading, isError: stageError, refetch: retryStage } = useGetLearningStageQuery();
  const stageId = selectedStage?.StageId ?? 0;
  const [page,setPage]=useState(1);
  useEffect(()=>setPage(1),[stageId,locale]);
  const { currentData: favorites, isLoading, isFetching, error, refetch: retryFavorites } = useGetUserProblemPageQuery({kind:'favorites',page,locale,stageId},{
    skip:stageId<=0,refetchOnMountOrArgChange:45,
  });
  const [toggleFavorite] = useToggleFavoriteMutation();
  const removing = useRef(false);
  const [removePending,setRemovePending] = useState(false);
  const [removeError,setRemoveError] = useState(false);

  // Favorites remain stored across stage changes; the student only browses
  // items belonging to the currently selected stage.
  const stageFavorites = favorites?.Items ?? [];
  const totalCount = favorites?.Total ?? 0;
  useEffect(()=>{if(favorites&&page>Math.max(1,Math.ceil(favorites.Total/5)))setPage(Math.max(1,Math.ceil(favorites.Total/5)));},[favorites,page]);

  const handleRemoveFavorite = async (problemId: number) => {
    if(removing.current)return;
    removing.current=true;setRemovePending(true);setRemoveError(false);
    try {
      await toggleFavorite({
        ProblemId: problemId,
        IsFavorite: false,
      }).unwrap();
    } catch {
      setRemoveError(true);
    } finally {
      removing.current=false;setRemovePending(false);
    }
  };


  return (
    <div data-practice-collection="favorites" className={design.workspace} style={{'--collection-accent':'#c51678'} as import('react').CSSProperties}>
      <PracticeCollectionHeader tone="favorite" title={t('favorites.title')} icon={Heart} ar={locale==='ar'} count={favorites == null ? undefined : mounted ? <AnimatedCounter end={totalCount} duration={700}/> : totalCount} countLabel={pickLocaleText(locale,'مسألة محفوظة','Saved problems','Opgeslagen opgaven')}/>

      {removeError && <p role="alert" className="mb-3 border border-destructive/30 bg-card p-3 text-sm text-destructive">{pickLocaleText(locale,'تعذّرت إزالة المسألة من المفضلة. حاول مرة أخرى.','Could not remove the saved problem. Please try again.','Kan de opgeslagen opgave niet verwijderen. Probeer het opnieuw.')}</p>}
      {/* Problems List */}
      {(error || stageError) && !favorites ? (
        <div className="flex flex-col items-center gap-4 text-red-500 dark:text-red-400 py-20">
          <AlertCircle className="h-12 w-12" />
          <p className="text-lg font-medium">{t('common.errorLoadingData')}</p>
          <Button onClick={() => { void retryStage(); if(stageId>0)void retryFavorites(); }} variant="outline">
            {t('common.retry')}
          </Button>
        </div>
      ) : stageLoading || isLoading || (isFetching&&!favorites) ? (
        <MathWorldSkeleton kind="problem" count={5}/>
      ) : stageFavorites.length > 0 ? (
        <div className={design.list}>
          {stageFavorites.map((problem) => (
            <div key={problem.Id} className={design.entry}>
              <ProblemCard compactCollection problem={problem} onRemoveFavorite={()=>void handleRemoveFavorite(problem.Id)} removeFavoriteDisabled={removePending}/>
            </div>
          ))}
          {totalCount>5&&<Pagination page={page} pageSize={5} total={totalCount} onPageChange={setPage} disabled={isFetching}/>}
        </div>
      ) : (
        <section className={design.empty}>
            <Heart className="h-16 w-16 mx-auto mb-4 text-red-500" />
            <h3 className="text-xl font-semibold mb-2">{t('favorites.empty.title')}</h3>
            <p className="text-muted-foreground mb-6">{t('favorites.empty.description')}</p>
            <Button asChild>
              <Link href="/dashboard/categories">
                  {pickLocaleText(locale, "استكشف الفئات", "Explore categories", "Onderwerpen verkennen")}
                <DirectionalArrow direction="forward" className="ms-2" />
              </Link>
            </Button>
        </section>
      )}
    </div>
  );
}