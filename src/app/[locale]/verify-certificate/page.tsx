'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import {API_BASE_URL} from '@/store/api/baseQuery';
import {Link} from '@/i18n/routing';
import {getIntlLocale, pickLocaleText, pickLocalizedField} from '@/i18n/text';
type Verification={Valid:boolean;TitleAr:string;TitleEn:string;TitleNl?:string|null;IssuedAtUtc:string;TotalProblems:number;RequiredSkills:number};
export default function VerifyCertificate(){
 const locale=useLocale();const [code,setCode]=useState('');const [result,setResult]=useState<Verification|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 async function verify(){if(busy||!(/^[a-f0-9]{32}$/i.test(code.trim())))return;setBusy(true);setResult(null);setError('');try{
  const response=await fetch(API_BASE_URL+'/certificates/verify/'+code.trim().toLowerCase(),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Accept-Language':locale,'X-Language':locale}});
  if(response.status===404){setError(pickLocaleText(locale,'لم يتم العثور على شهادة بهذا الرمز.','No certificate found for this code.','Geen certificaat gevonden voor deze code.'));return;}
  if(!response.ok)throw Error('request');const data=await response.json() as Verification;if(data.Valid!==true)throw Error('invalid');setResult(data);
 }catch{setError(pickLocaleText(locale,'تعذّر التحقق. أعد المحاولة.','Verification unavailable. Try again.','Verificatie is niet beschikbaar. Probeer opnieuw.'))}finally{setBusy(false)}}
 return <main className="mx-auto max-w-xl space-y-5 px-4 py-12"><Link href="/" className="text-primary">MathSuper</Link><h1 className="text-2xl font-bold">{pickLocaleText(locale,'التحقق من شهادة','Verify certificate','Certificaat verifiëren')}</h1><p>{pickLocaleText(locale,'أدخل رمز التحقق الموجود في الشهادة. لا تعرض صفحة التحقق اسم الطالب حفاظاً على الخصوصية.','Enter the verification code printed on the certificate. Holder names are not disclosed for privacy.','Voer de verificatiecode op het certificaat in. Om privacyredenen wordt de naam van de houder niet getoond.')}</p>
 <form onSubmit={e=>{e.preventDefault();void verify()}} className="space-y-3"><label className="block">{pickLocaleText(locale,'رمز التحقق','Verification code','Verificatiecode')}<input autoComplete="off" dir="ltr" value={code} maxLength={32} disabled={busy} onChange={e=>{setCode(e.target.value);setResult(null);setError('')}} className="mt-1 w-full rounded-xl border bg-background p-3"/></label><button disabled={busy||!(/^[a-f0-9]{32}$/i.test(code.trim()))} className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50">{pickLocaleText(locale,'تحقق','Verify','Verifiëren')}</button></form>
 {error&&<p role="alert">{error}</p>}{result&&<section className="space-y-2 rounded-xl border p-4" role="status"><h2 className="font-bold text-emerald-600">{pickLocaleText(locale,'شهادة صادرة عن MathSuper','Certificate issued by MathSuper','Certificaat uitgegeven door MathSuper')}</h2><p>{pickLocalizedField(locale,{ar:result.TitleAr,en:result.TitleEn,nl:result.TitleNl})}</p><p>{new Date(result.IssuedAtUtc).toLocaleDateString(getIntlLocale(locale))}</p><p>{pickLocaleText(locale,'المسائل / المهارات','Problems / skills','Opgaven / vaardigheden')}: {result.TotalProblems} / {result.RequiredSkills}</p><p className="text-sm">{pickLocaleText(locale,'الرمز يؤكد وجود شهادة صادرة ولا يثبت هوية حاملها.','The code confirms issuance, not the holder’s identity.','De code bevestigt de uitgifte, maar niet de identiteit van de houder.')}</p></section>}</main>;
}
