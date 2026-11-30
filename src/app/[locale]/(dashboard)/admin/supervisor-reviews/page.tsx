'use client';
import {useEffect} from 'react';
import {useRouter} from '@/i18n/routing';
export default function SupervisorReviewsRedirect(){
  const router=useRouter();
  useEffect(()=>{router.replace('/admin/supervisors?tab=reviews');},[router]);
  return null;
}
