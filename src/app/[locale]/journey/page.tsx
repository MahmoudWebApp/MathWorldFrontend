import { redirect } from 'next/navigation';

// The basic and Premium journey share the canonical private screen.
export default async function LegacyJourney({params}:{params:Promise<{locale:string}>}) {
  const {locale}=await params;
  redirect(`/${locale}/dashboard/analytics`);
}
