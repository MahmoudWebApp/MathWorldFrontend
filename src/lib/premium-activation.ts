// Public subscription offer. Account permissions and expiry remain backend-owned.
export const PREMIUM_ANNUAL_PRICE_USD = 10;
const WHATSAPP_BUSINESS_NUMBER = '31659157919';

export function getPremiumActivation(ar: boolean, locale?: string) {
  if (locale === 'nl') {
    return { price: '$' + PREMIUM_ANNUAL_PRICE_USD + ' per jaar', description: 'Neem contact met ons op via WhatsApp om je abonnement handmatig te activeren. Online betalen is momenteel niet beschikbaar en er is geen automatische verlenging.', label: 'Neem contact op via WhatsApp voor activatie', href: 'https://wa.me/' + WHATSAPP_BUSINESS_NUMBER + '?text=' + encodeURIComponent('Hallo MathSuper, ik wil graag mijn jaarlijkse Premium-abonnement activeren.') };
  }
  const message = ar
    ? 'مرحباً MathSuper، أرغب في تفعيل اشتراك Premium السنوي.'
    : 'Hello MathSuper, I would like to activate my annual Premium subscription.';
  return {
    price: ar ? `${PREMIUM_ANNUAL_PRICE_USD} دولارات سنوياً` : `$${PREMIUM_ANNUAL_PRICE_USD} per year`,
    description: ar
      ? 'تواصل معنا عبر واتساب لتفعيل اشتراكك يدوياً. لا تتوفر بوابة دفع إلكتروني حالياً، ولا يوجد تجديد تلقائي.'
      : 'Contact us on WhatsApp to activate your subscription manually. Online checkout is not currently available and there is no automatic renewal.',
    label: ar ? 'تواصل معنا على واتساب للتفعيل' : 'Contact us on WhatsApp to activate',
    href: `https://wa.me/${WHATSAPP_BUSINESS_NUMBER}?text=${encodeURIComponent(message)}`,
  };
}
