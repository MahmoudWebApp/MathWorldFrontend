import type {ReactNode} from 'react';
import type {LucideIcon} from 'lucide-react';
import {StudentGridHeader,type StudentHeaderTone} from './StudentGridHeader';

export function PracticeCollectionHeader({title,icon,ar,count,countLabel,tone}:{title:string;icon:LucideIcon;ar:boolean;count?:ReactNode;countLabel?:string;tone:StudentHeaderTone}){
  return <StudentGridHeader tone={tone} title={title} icon={icon} kicker={ar?'مساحة التدريب والمراجعة':'PRACTICE & REVIEW'}
    meta={count!==undefined?<><strong className="tabular-nums"><bdi dir="ltr">{count}</bdi></strong>{countLabel&&<span>{countLabel}</span>}</>:undefined}/>;
}
