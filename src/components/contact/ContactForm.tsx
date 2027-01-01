'use client';
import {useState,type FormEvent} from 'react';
import {useLocale} from 'next-intl';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {pickLocaleText} from '@/i18n/text';
import {Send,MessageCircle} from 'lucide-react';
import {useSendContactMutation} from '@/store/api/notificationsApi';
const field='mw-filter-field block w-full';
const categories=[['complaint','شكوى أو الإبلاغ عن مشكلة','Complaint or problem report','Klacht of probleem melden'],['suggestion','اقتراح تحسين للمنصة','Improvement suggestion','Suggestie ter verbetering'],['feedback','رأي أو تقييم عام','Feedback','Feedback of beoordeling'],['inquiry','استفسار عام أو حول الاشتراكات','General or subscription inquiry','Algemene vraag of vraag over abonnementen'],['other','أخرى','Other','Overig']] as const;
export function ContactForm(){
 const locale=useLocale();
 const user=useSelector((s:RootState)=>s.auth.user);
 const [name,setName]=useState<string|null>(null),[email,setEmail]=useState<string|null>(null);
 const [category,setCategory]=useState(''),[subject,setSubject]=useState(''),[message,setMessage]=useState('');
 const [send,{isLoading}]=useSendContactMutation();
 const [status,setStatus]=useState<'idle'|'sent'|'error'>('idle');
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(isLoading)return;setStatus('idle');
  try{const result=await send({Name:(name??user?.FullName??'').trim(),Email:(email??user?.Email??'').trim(),Category:category,Subject:subject.trim(),Message:message.trim()}).unwrap();if(!result.Received)throw Error('ContactFailed');setStatus('sent');setMessage('');setSubject('');setCategory('');}catch{setStatus('error');}
 }
 return <section className="min-w-0 w-full"><form className="mw-contact-panel space-y-4" onSubmit={submit}>
 <header className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><MessageCircle size={22}/></span><div><h2 className="text-xl font-bold">{pickLocaleText(locale,'أرسل رسالة','Send a message','Stuur een bericht')}</h2><p className="text-sm text-muted-foreground">{pickLocaleText(locale,'شاركنا ملاحظاتك أو استفسارك.','Share your feedback or question.','Deel je feedback of vraag.')}</p></div></header>
 <div className="grid min-w-0 gap-4 sm:grid-cols-2"><label className="min-w-0 space-y-2 text-sm font-semibold">{pickLocaleText(locale,'الاسم الكامل','Full name','Volledige naam')}<input className={field} required minLength={2} maxLength={100} autoComplete="name" value={name??user?.FullName??''} onChange={e=>setName(e.target.value)}/></label><label className="space-y-2 text-sm font-semibold">{pickLocaleText(locale,'البريد الإلكتروني','Email','E-mailadres')}<input className={field} required type="email" maxLength={254} autoComplete="email" dir="ltr" value={email??user?.Email??''} onChange={e=>setEmail(e.target.value)}/></label></div>
 <label className="block space-y-2 text-sm font-semibold">{pickLocaleText(locale,'نوع الرسالة','Message category','Categorie')}<select className={field} value={category} required onChange={e=>setCategory(e.target.value)}><option value="">{pickLocaleText(locale,'اختر نوع الرسالة','Choose category','Kies een categorie')}</option>{categories.map(c=><option key={c[0]} value={c[0]}>{pickLocaleText(locale,c[1],c[2],c[3])}</option>)}</select></label>
 <label className="block space-y-2 text-sm font-semibold">{pickLocaleText(locale,'عنوان الرسالة (اختياري)','Subject (optional)','Onderwerp (optioneel)')}<input className={field} maxLength={100} value={subject} onChange={e=>setSubject(e.target.value)}/></label>
 <label className="block space-y-2 text-sm font-semibold">{pickLocaleText(locale,'نص الرسالة','Message','Bericht')}<textarea className={field} required minLength={10} maxLength={500} rows={5} value={message} onChange={e=>setMessage(e.target.value)}/><span className="block text-end text-xs text-muted-foreground">{message.length}/500</span></label>
 {status==='sent'&&<p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300">{pickLocaleText(locale,'وصلت رسالتك إلى صندوق الإدارة. شكراً لتواصلك.','Your message reached the administration inbox. Thank you.','Je bericht is ontvangen door ons team. Bedankt voor je bericht.')}</p>}
 {status==='error'&&<p role="alert" className="rounded-xl bg-destructive/10 p-3 text-destructive">{pickLocaleText(locale,'لم تُرسل الرسالة. تحقق من الحقول وحاول مجدداً لاحقاً.','Message not sent. Check the fields and try again later.','Bericht niet verzonden. Controleer de velden en probeer het later opnieuw.')}</p>}
 <button type="submit" disabled={isLoading} className="mw-button-primary mw-button-standard inline-flex min-h-11 items-center gap-2 px-5 py-3 font-bold text-white disabled:opacity-50"><Send size={17}/>{isLoading?pickLocaleText(locale,'جارٍ الإرسال…','Sending…','Verzenden…'):pickLocaleText(locale,'إرسال الرسالة','Send message','Bericht verzenden')}</button>
 </form></section>;
}
