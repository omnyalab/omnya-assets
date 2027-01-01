// 1/1/2027: everything /learn sells, in one place, for the three versions of the new page. Same products, prices and
// /go/ links as before (lib/learn.ts); nothing here is typed twice.
import { goHref, prices, type ProductId } from '../lib/learn';
import { t, type Lang } from '../i18n';

export const SKOOL = 'https://www.skool.com/the-3d-future/about';

export function shelf(lang: Lang) {
  const L = t(lang).learn;
  const eur = (n: number) => (lang === 'it' ? `${n} €` : `€${n}`);
  const fl = lang === 'ar' ? 'en' : lang;
  const go = (id: ProductId) => goHref(id, lang);
  const sum = prices['white-to-real'] + prices.reel + prices['before-it-exists'];
  const books = L.books.map((b, i) => {
    const diff = prices.bundle - prices[b.id as keyof typeof prices];
    return {
      ...b,
      name: L.n27.names[i],
      // playbook 02 exists in English only (private/learn/it has 01 and 03)
      for: lang === 'it' && b.id === 'reel' ? `${b.for}, PDF in inglese` : b.for,
      img: `/studio/book_${b.id}_${fl}_mobile.webp`,
      big: `/studio/book_${b.id}_${fl}.webp`,
      href: go(b.id as ProductId),
      // "Are you sure?" (7/11): before paying for one, the pack for the same or a little more (scripts/learn.ts)
      buy: {
        'data-buy': '', 'data-name': b.a + ' ' + b.b, 'data-price': b.price, 'data-diff': String(diff), 'data-diff-eur': eur(diff),
        'data-go': go(b.id as ProductId), 'data-bundle-go': go('bundle'), 'data-bundle-price': L.bundleB,
      },
    };
  });
  const bundle = { href: go('bundle'), price: eur(prices.bundle), was: eur(sum), save: eur(sum - prices.bundle) };
  const lessons = L.lessons.map((l, i) => ({ ...l, line: L.n27.lessonFor[i], href: go(l.id as ProductId) }));
  return { L, N: L.n27, books, bundle, lessons, faq: L.n27.faq.map((n) => L.faq[n - 1]) };
}
