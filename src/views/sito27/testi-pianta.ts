// 1/1/2027, third round (Nico): the page starts from a 2D floor plan and, while you scroll, the same room becomes what we do
// for a client, one step after the other: rough 3D, notes, photos, film, interactive 3D. Every word of it, in three languages.
import type { Lang } from '../../i18n';
const en = {
  hA: 'Step by step', hB: 'together with you',
  lead: 'From your 2D plan to photos, films and interactive 3D. You approve each step before we start the next',
  who: 'Nico, founder', whoText: 'Nothing leaves the studio in Venice until he and his team of five say yes', cue: 'Scroll to see it all', nicoAlt: 'Nicola Ghizzo, founder of Omnya Lab',
  plan: 'The floor plan of a penthouse: kitchen, dining table, living room and terrace',
  say: [
    ['First, the 3D', 'around your 2D plan', 'We build it from your plan and send it to you. You tell us what works and what doesn’t'],
    ['You change it', 'until it is perfect', 'Changes are ready in a couple of hours. Then your materials go on the 3D, and we go on when you approve it'],
    ['Then the photos', 'ultra-realistic', 'Same way: we send them, you change what you want, until you approve them all'],
    ['Then the films', 'from those photos', 'The 3D already moves, so you choose every view before we make the film'],
    ['The interactive 3D', 'with the films inside', 'This is only the basic 3D. The final one is ultra-realistic, with the photos and films you approved'],
  ],
  note: 'Can the sofa face the sea?', done: 'Done',
  rooms: ['Kitchen', 'Dining', 'Living room', 'Terrace'], drag: 'Drag to look around',
  endA: 'Write to the team', endB: 'for your next building', team: 'Nico and his team of five',
  numA: 'More than 900 customers', numB: 'in over 80 countries', start: 'Write to us', demo: 'Try the free demo',
  send: { t: 'Start with your plan', p: 'The message is already written, just add your plan', mail: 'Email', close: 'Close' },
  alts: ['The kitchen, with oak fronts and a travertine island', 'The dining table, with the kitchen behind it', 'The living room at sunset'],
};
type Testi = typeof en;
const it: Testi = {
  hA: 'Passo dopo passo', hB: 'insieme a te',
  lead: 'Dalla tua pianta 2D a foto, video e 3D interattivo. Approvi ogni passo prima che iniziamo il prossimo',
  who: 'Nico, fondatore', whoText: 'Niente esce dallo studio a Venezia finché lui e il suo team di cinque non dicono sì', cue: 'Scorri per vedere tutto', nicoAlt: 'Nicola Ghizzo, fondatore di Omnya Lab',
  plan: 'La pianta di un attico: cucina, tavolo da pranzo, salotto e terrazza',
  say: [
    ['Prima il 3D', 'attorno alla tua pianta', 'Lo costruiamo dalla pianta 2D e te lo mandiamo. Ci dici cosa va bene e cosa no'],
    ['Lo cambi tu', 'finché è perfetto', 'Le modifiche sono pronte in un paio d’ore. Poi mettiamo i tuoi materiali nel 3D, e andiamo avanti quando lo approvi'],
    ['Poi le foto', 'ultra realistiche', 'Stesso modo: te le mandiamo e cambi quello che vuoi, finché le approvi tutte'],
    ['Poi i video', 'fatti dalle tue foto', 'Il 3D si muove già, così scegli ogni vista prima che facciamo il video'],
    ['E il 3D interattivo', 'con dentro i video', 'Questo è solo il 3D di base. Quello finale è ultra realistico, con le foto e i video che hai approvato'],
  ],
  note: 'Il divano può guardare il mare?', done: 'Fatto',
  rooms: ['Cucina', 'Pranzo', 'Salotto', 'Terrazza'], drag: 'Trascina per guardarti attorno',
  endA: 'Scrivi al team', endB: 'per il tuo prossimo edificio', team: 'Nico e il suo team di cinque',
  numA: 'Più di 900 clienti', numB: 'in oltre 80 paesi', start: 'Scrivici', demo: 'Prova la demo gratis',
  send: { t: 'Partiamo dalla tua pianta', p: 'Il messaggio è già scritto, aggiungi solo la pianta', mail: 'Email', close: 'Chiudi' },
  alts: ['La cucina, con ante in rovere e isola in travertino', 'Il tavolo da pranzo, con la cucina dietro', 'Il salotto al tramonto'],
};
const ar: Testi = {
  hA: 'خطوة بخطوة', hB: 'معك',
  lead: 'من مخططك ثنائي الأبعاد إلى الصور والأفلام والتجربة التفاعلية. توافق على كل خطوة قبل أن نبدأ التالية',
  who: 'نيكو، المؤسس', whoText: 'لا يخرج أي عمل من الاستوديو في البندقية قبل أن يوافق عليه هو وفريقه المكوّن من خمسة أشخاص', cue: 'مرّر لرؤية كل شيء', nicoAlt: 'نيكولا غيتسو، مؤسس أومنيا لاب',
  plan: 'مخطط بنتهاوس: مطبخ وطاولة طعام وغرفة معيشة وشرفة',
  say: [
    ['أولًا النموذج', 'حول مخططك', 'نبنيه من مخططك ثنائي الأبعاد ونرسله إليك، وتخبرنا بما يعجبك وما لا يعجبك'],
    ['تغيّره كما تريد', 'حتى يصبح مثاليًا', 'التعديلات جاهزة خلال ساعتين تقريبًا. ثم نضع موادك على النموذج، وننتقل إلى التالي عندما توافق'],
    ['ثم الصور', 'فائقة الواقعية', 'نرسلها وتغيّر ما تريد حتى توافق عليها'],
    ['ثم الأفلام', 'من صورك', 'تختار كل زاوية في النموذج قبل الفيلم'],
    ['ثم التجربة التفاعلية', 'والأفلام بداخلها', 'هذا هو النموذج الأساسي فقط، أما النسخة النهائية فواقعية للغاية، بالصور والأفلام التي وافقت عليها'],
  ],
  note: 'هل يمكن أن تواجه الأريكة البحر؟', done: 'تم',
  rooms: ['المطبخ', 'الطعام', 'المعيشة', 'الشرفة'], drag: 'اسحب لتنظر من حولك',
  endA: 'اكتب إلى الفريق', endB: 'من أجل مبناك القادم', team: 'نيكو وفريقه المكوّن من خمسة أشخاص',
  numA: 'أكثر من 900 عميل', numB: 'في أكثر من 80 دولة', start: 'راسلنا', demo: 'جرّب العرض مجانًا',
  send: { t: 'لنبدأ من مخططك', p: 'الرسالة مكتوبة مسبقًا، أضف مخططك فقط', mail: 'البريد الإلكتروني', close: 'إغلاق' },
  alts: ['المطبخ بواجهات من البلوط وجزيرة من الترافرتين', 'طاولة الطعام وخلفها المطبخ', 'غرفة المعيشة عند الغروب'],
};
export const testiPianta = (lang: Lang): Testi => ({ en, it, ar })[lang];
