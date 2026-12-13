/** Presentation only: canonical published grade code, never age or entitlement. */
export type StudentPresentation = 'early'|'discovery'|'independent'|'professional'|'standard';
export function studentPresentation(track:{Code?:string;Kind?:string;StageId?:number}):StudentPresentation {
  const kind=track.Kind?.toLowerCase();
  const match=kind==='grade'?/^grade-([1-9]|1[0-2])$/.exec(track.Code??''):null;
  if(match){
    const grade=Number(match[1]);
    return grade<=3?'early':grade<=6?'discovery':'independent';
  }
  // Existing public catalog explicitly identifies stage 4 as university.
  return kind==='course'&&track.StageId===4?'professional':'standard';
}

/** Only adapt a journey if the already fetched selection matches its scope. */
export function journeyPresentation(selection:{StageId:number|null;TrackId:number|null;Track?:{Id:number;StageId:number;Code?:string;Kind?:string}|null}|undefined,stageId:number|undefined,trackId:number|undefined):StudentPresentation {
  const track=selection?.Track;
  return trackId&&stageId&&selection?.TrackId===trackId&&selection.StageId===stageId&&track?.Id===trackId&&track.StageId===stageId
    ?studentPresentation(track):'standard';
}
