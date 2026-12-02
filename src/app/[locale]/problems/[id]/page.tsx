import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getTokenState } from '@/lib/sessionTokenState';
import ProblemDetailClient from './ProblemDetailClient';

// Legacy student bookmarks route into the private workspace. Admins retain
// their existing detail view. The token is only a routing hint; AuthGuard
// and all API authorization checks still run independently.
export default async function LegacyProblemPage({params,searchParams}:{
 params:Promise<{locale:string;id:string}>;
 searchParams:Promise<Record<string,string|string[]|undefined>>;
}){
 const {locale,id}=await params;
 const {authenticated,role}=getTokenState((await cookies()).get('token')?.value);
 if(authenticated&&role==='Student'){
  const query=new URLSearchParams();
  for(const [key,value] of Object.entries(await searchParams)){
   if(Array.isArray(value)){for(const item of value)query.append(key,item);}
   else if(typeof value==='string')query.append(key,value);
  }
  const suffix=query.toString();
  redirect('/'+(locale==='en'?'en':'ar')+'/dashboard/problems/'+encodeURIComponent(id)+(suffix?'?'+suffix:''));
 }
 return <ProblemDetailClient/>;
}
