import 'server-only';
import snapshot from '@/static-data/snapshot.json';
export const SITE_URL=(process.env.NEXT_PUBLIC_SITE_URL?.trim()||'https://mathsuper-static.vercel.app').replace(/\/$/,'');
export interface PublicStage {
  Id: number;
  NameAr: string;
  NameEn: string;
  DescriptionAr?: string;
  DescriptionEn?: string;
  Order: number;
}
export interface PublicCategory {
  Id: number;
  StageId: number;
  NameAr: string;
  NameEn: string;
  DescriptionAr?: string;
  DescriptionEn?: string;
  Order: number;
}


export interface PublicStageExample {
  Id: number;
  TitleAr: string;
  TitleEn: string;
  QuestionTextAr: string;
  QuestionTextEn: string;
  CategoryNameAr: string;
  CategoryNameEn: string;
}


export interface PublicTrack {
  Id:number;StageId:number;Code:string;Kind:'grade'|'course';NameAr:string;NameEn:string;
  DescriptionAr:string;DescriptionEn:string;
}
export interface PublicTrackDetail {
  Track:PublicTrack;
  Categories:{Id:number;NameAr:string;NameEn:string;DescriptionAr:string;DescriptionEn:string;IsFree:boolean;ProblemsCount:number}[];
  Skills:{Id:number;CategoryId:number;NameAr:string;NameEn:string;DescriptionAr:string;DescriptionEn:string}[];
  Examples:{Id:number;CategoryId:number;TitleAr:string;TitleEn:string}[];
}

export const getPublicStages=async():Promise<PublicStage[]>=>snapshot.stages as PublicStage[];
export const getPublicCategories=async():Promise<PublicCategory[]>=>snapshot.categories as PublicCategory[];
export async function getPublicStageExamples(_stageId:number):Promise<PublicStageExample[]>{void _stageId;return []}
export async function getPublicTracks(stageId:number):Promise<PublicTrack[]>{return ((snapshot.tracks as unknown as Record<string,{Items:PublicTrack[]}>)[String(stageId)]?.Items??[])}
export async function getPublicTrack(stageId:number,id:number):Promise<PublicTrackDetail|null>{const detail=(snapshot.details as unknown as Record<string,PublicTrackDetail>)[String(id)];return detail?.Track.StageId===stageId?detail:null}
