'use client';
import {PublicTrackCatalog} from '@/components/curriculum/TrackViews';
export default function StageCategoriesClient({stageId}:{stageId:number}){return <section className="mx-auto w-full max-w-[1480px] px-4 pb-16 pt-2 sm:px-6 lg:px-12"><PublicTrackCatalog stageId={stageId}/></section>}