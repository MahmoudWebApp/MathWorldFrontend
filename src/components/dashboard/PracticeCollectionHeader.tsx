import type {ReactNode} from 'react';
import type {LucideIcon} from 'lucide-react';
import styles from './PracticeCollection.module.css';

export function PracticeCollectionHeader({title,icon:Icon,ar,count,countLabel}:{title:string;icon:LucideIcon;ar:boolean;count?:ReactNode;countLabel?:string}){
  return <header className={styles.heading}>
    <div className={styles.headingCopy}>
      <span className={styles.headingIcon}><Icon className="h-6 w-6" aria-hidden="true"/></span>
      <div className="min-w-0">
        <p className={styles.kicker}>{ar?'مساحة التدريب والمراجعة':'PRACTICE & REVIEW'}</p>
        <h1 className={styles.title+" mw-heading-gradient"}>{title}</h1>
      </div>
    </div>
    {count!==undefined&&<div className={styles.headingCount}><strong>{count}</strong>{countLabel&&<span>{countLabel}</span>}</div>}
  </header>;
}
