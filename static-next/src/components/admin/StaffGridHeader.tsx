import type {ReactNode} from 'react';
import {type LucideIcon,ShieldCheck} from 'lucide-react';
import atlas from './AdminAtlas.module.css';

type Tone='curriculum'|'review'|'subscription'|'operations';
/** Operational title only; leaves management controls on their own theme surface. */
export function StaffGridHeader({title,tone='operations',icon:Icon=ShieldCheck,actions,description}:{title:string;tone?:Tone;icon?:LucideIcon;actions?:ReactNode;description?:ReactNode}){
 return <header className={atlas.heading} data-staff-grid-header={tone}>
   <div className="min-w-0 flex-1"><h1>{title}</h1>{description&&<p className="mt-2 text-sm">{description}</p>}</div>
   <Icon className="h-8 w-8 shrink-0" aria-hidden="true"/>
   {actions&&<div role="group" className="flex flex-wrap gap-2">{actions}</div>}
 </header>;
}
