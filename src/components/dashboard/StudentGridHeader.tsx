import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import styles from './StudentGridHeader.module.css';

export type StudentHeaderTone='home'|'topics'|'challenge'|'exam'|'journey'|'review'|'favorite'|'solved'|'achievement'|'settings'|'certificate'|'leaderboard';
type Props=Omit<ComponentPropsWithoutRef<'header'>,'title'|'children'> & {
  tone:StudentHeaderTone;title:string;kicker?:ReactNode;subtitle?:ReactNode;description?:ReactNode;meta?:ReactNode;actions?:ReactNode;art?:ReactNode;icon?:LucideIcon;children?:ReactNode;
};
/** Shared title treatment for the private student workspace. Decorative geometry is code, never an image. */
export function StudentGridHeader({tone,title,kicker,subtitle,description,meta,actions,art,icon:Icon,children,className,...attributes}:Props){
  return <header {...attributes} data-student-grid-header={tone} className={[styles.header,className].filter(Boolean).join(' ')}>
    <div className={styles.copy}>
      {kicker&&<div className={styles.kicker}>{kicker}</div>}
      <h1 className={styles.title}>{title}</h1>
      {subtitle&&<p className={styles.subtitle}>{subtitle}</p>}
      {description&&<p className={styles.description}>{description}</p>}
      {meta&&<div className={styles.meta}>{meta}</div>}
      {children}
      {actions&&<div className={styles.actions}>{actions}</div>}
    </div>
    <div className={styles.art} aria-hidden="true">
      {art??<div className={styles.orbit}>
        <svg viewBox="0 0 160 128" fill="none" focusable="false">
          <circle cx="80" cy="64" r="52" stroke="white" opacity=".18" strokeDasharray="3 5"/>
          <ellipse cx="80" cy="64" rx="63" ry="31" transform="rotate(-32 80 64)" stroke="var(--header-accent)" opacity=".8"/>
          <path d="M80 13 124 39 124 89 80 115 36 89 36 39Z" stroke="white" opacity=".3"/>
          <circle cx="80" cy="64" r="34" stroke="var(--header-accent)" strokeWidth="1.5"/>
          <circle cx="133" cy="28" r="4" fill="var(--header-accent)"/>
          <path d="M15 99h14m-7-7v14 M132 96h14m-7-7v14" stroke="white" opacity=".75"/>
        </svg>
        {Icon&&<Icon className={styles.icon} strokeWidth={1.6}/>}
      </div>}
    </div>
  </header>;
}
