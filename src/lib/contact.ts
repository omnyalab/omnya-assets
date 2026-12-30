import { t, type Lang } from '../i18n';

// Every link here comes from docs/CONTACTS.md, unchanged.
export const contact = {
  email: 'info@omnyalab.com',
  /** 6/12 (Nico): orders, downloads, refunds and the club write here; projects stay on info@. */
  support: 'support@omnyalab.com',
  phone: '+39 379 222 0465',
  phoneHref: 'tel:+393792220465',
  phoneNote: 'International: WhatsApp or email only',
  /** 6/12 (Nico, D1): one studio in Venice, clients all over the world. */
  places: 'Venice, Italy',
  instagram: 'https://www.instagram.com/omnyalab/',
  linkedin: 'https://www.linkedin.com/in/nicolaghizzo',
  linkedinCompany: 'https://www.linkedin.com/company/omnya-lab/',
  facebook: 'https://www.facebook.com/1366274633235689',
  threads: 'https://www.threads.net/@omnyalab',
  /** The name shown next to the VAT number in the footer. 10/11 (Nico): the studio's name, not his own (the Meta review
   *  that wanted the sole trader's name is dropped). */
  legal: 'Omnya Lab',
  vat: '05578770264',
  /** The free 30-minute call, booked on our own page (it replaced Calendly). */
  bookCall: '/book/call',
};

// Pre-filled messages follow the page language (i18n, messages).

/** The live demo the site sends people to. 4/12 (Nico): Burj Al Waha, the newest tower, where you pick a floor and walk into the rooms;
 *  the old SAMAR choose-your-floor stays online but no button points to it any more.
 *  30/12 (Nico): the free demo is the Kilvan tower, the same as the home hero, in the three languages. */
export const demoHref = (lang: Lang) => `${lang === 'en' ? '' : `/${lang}`}/demo/kilvan/`;

export function sampleLinks(lang: Lang) {
  // 10/11 (Nico): no more "I'd like to request a free sample". The round WhatsApp button, the footer and the contact
  // page open a plain message about a project, written in i18n (messages) for both languages.
  const m = t(lang).messages;
  return {
    whatsapp: `https://wa.me/393792220465?text=${encodeURIComponent(m.whatsapp)}`,
    email: `mailto:${contact.email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`,
  };
}
