import Link from 'next/link';
import snapshot from '@/static-data/snapshot.json';
export const dynamicParams=false;
export function generateStaticParams({params}:{params:{stageId:string}}){const map=snapshot.tracks as Record<string,{Items:{Id:number}[]}>;return (map[params.stageId]?.Items??[]).map(t=>({trackId:String(t.Id)}))}
export default async function TrackPage({params}:{params:Promise<{locale:string;stageId:string;trackId:string}>}){const {locale,stageId,trackId}=await params;const url='/'+locale+'/stages/'+stageId+'/#track-'+trackId;return <section className="p-8"><meta httpEquiv="refresh" content={'0;url='+url}/><Link href={url}>{locale==='ar'?'عرض الصف أو المساق':'View grade or course'}</Link></section>}