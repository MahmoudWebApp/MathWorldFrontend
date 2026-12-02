import { redirect } from 'next/navigation';

// Compatibility only: the challenge always lives in the private student shell.
export default async function LegacyDailyChallenge({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  redirect(`/${locale}/dashboard/daily-challenge`);
}
