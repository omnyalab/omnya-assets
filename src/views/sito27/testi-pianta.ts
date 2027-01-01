// 1/1/2027, third round (Nico): the page starts from a 2D floor plan and, while you scroll, the same room becomes what we do
// for a client, one step after the other: rough 3D, notes, photos, film, interactive 3D. Every word of it, in three languages.
import type { Lang } from '../../i18n';
const en = {
  next: ['See it in 3D', 'Ask for a change', 'See the photos', 'Play the film', 'Walk inside', 'Go to the living room', 'Go to the terrace', 'Start your project'], back: 'Back',
  lead: 'You send a floor plan, we turn it into photos, films and interactive 3D',
  who: 'Nico, founder', whoText: 'Nothing leaves the studio until he and his team of five say yes', cue: 'Scroll to see it all', nicoAlt: 'Nicola Ghizzo, founder of Omnya Lab',
  plan: 'The floor plan of a penthouse: kitchen, dining table, living room and terrace',
  say: [
    ['First, a rough 3D', 'from your floor plan', 'Plans, a model or a few photos are enough to start'],
    ['You tell us what to change', 'and we change it', 'Every two or three days we send you the next step, and nothing moves on until you say yes'],
    ['Then the photos', 'with your materials', 'Every room looks finished before a single tile is laid'],
    ['Then the film', 'from morning to sunset', 'For your launch, your website and your socials'],
    ['And the interactive 3D', 'your buyers walk in', 'They open a link on their phone and look around every room'],
  ],
  note: 'Can the sofa face the sea?', done: 'Done',
  rooms: ['Kitchen', 'Dining', 'Living room', 'Terrace'], drag: 'Drag to look around',
  numA: 'More than 900 customers', numB: 'in over 80 countries', start: 'Send us your plan', demo: 'Try the free demo',
  send: { t: 'Start with your plan', p: 'The message is already written, just add your plan', mail: 'Email', close: 'Close' },
  alts: ['The kitchen, with oak fronts and a travertine island', 'The dining table, with the kitchen behind it', 'The living room at sunset'],
};
type Testi = typeof en;
const it: Testi = {
  next: ['Guardalo in 3D', 'Chiedi una modifica', 'Guarda le foto', 'Fai partire il video', 'Entra dentro', 'Vai in salotto', 'Vai in terrazza', 'Inizia il tuo progetto'], back: 'Indietro',
  lead: 'Ci mandi una pianta, la trasformiamo in foto, video e 3D interattivi',
  who: 'Nico, fondatore', whoText: 'Niente esce dallo studio finché lui e il suo team di cinque non dicono sì', cue: 'Scorri per vedere tutto', nicoAlt: 'Nicola Ghizzo, fondatore di Omnya Lab',
  plan: 'La pianta di un attico: cucina, tavolo da pranzo, salotto e terrazza',
  say: [
    ['Prima un 3D grezzo', 'dalla tua pianta', 'Per partire bastano le piante, un modello o qualche foto'],
    ['Ci dici cosa cambiare', 'e lo cambiamo', 'Ogni due o tre giorni ti mandiamo il passo successivo, e si va avanti solo quando dici di sì'],
    ['Poi le foto', 'con i tuoi materiali', 'Ogni stanza sembra finita prima di posare una sola piastrella'],
    ['Poi il video', 'dal mattino al tramonto', 'Per il lancio, per il sito e per i tuoi social'],
    ['E il 3D interattivo', 'chi compra ci entra', 'Apre un link dal telefono e si guarda attorno in ogni stanza'],
  ],
  note: 'Il divano può guardare il mare?', done: 'Fatto',
  rooms: ['Cucina', 'Pranzo', 'Salotto', 'Terrazza'], drag: 'Trascina per guardarti attorno',
  numA: 'Più di 900 clienti', numB: 'in oltre 80 paesi', start: 'Mandaci la tua pianta', demo: 'Prova la demo gratis',
  send: { t: 'Partiamo dalla tua pianta', p: 'Il messaggio è già scritto, aggiungi solo la pianta', mail: 'Email', close: 'Chiudi' },
  alts: ['La cucina, con ante in rovere e isola in travertino', 'Il tavolo da pranzo, con la cucina dietro', 'Il salotto al tramonto'],
};
const ar: Testi = {
  next: ['شاهده بتقنية 3D', 'اطلب تعديلًا', 'شاهد الصور', 'شغّل الفيلم', 'ادخل المنزل', 'إلى غرفة المعيشة', 'إلى التراس', 'ابدأ مشروعك'], back: 'رجوع',
  lead: 'ترسل لنا مخططًا، فنحوّله إلى صور وأفلام وتجارب ثلاثية الأبعاد تفاعلية',
  who: 'نيكو، المؤسس', whoText: 'لا يخرج أي عمل من الاستوديو قبل أن يوافق عليه هو وفريقه المكوّن من خمسة أشخاص', cue: 'مرّر لرؤية كل شيء', nicoAlt: 'نيكولا غيتسو، مؤسس أومنيا لاب',
  plan: 'مخطط بنتهاوس: مطبخ وطاولة طعام وغرفة معيشة وشرفة',
  say: [
    ['أولًا نموذج بسيط', 'من مخططك', 'تكفي المخططات أو نموذج أو بعض الصور لنبدأ'],
    ['تخبرنا بما تريد تغييره', 'ونحن نغيّره', 'كل يومين أو ثلاثة نرسل لك الخطوة التالية، ولا ننتقل إلى ما بعدها إلا بعد موافقتك'],
    ['ثم الصور', 'بالمواد التي اخترتها', 'تبدو كل غرفة جاهزة قبل تركيب أول بلاطة'],
    ['ثم الفيلم', 'من الصباح إلى الغروب', 'لإطلاق مشروعك ولموقعك ولحساباتك'],
    ['ثم التجربة التفاعلية', 'ويدخلها المشترون', 'يفتحون رابطًا من الهاتف ويتجولون بأنظارهم في كل غرفة'],
  ],
  note: 'هل يمكن أن تواجه الأريكة البحر؟', done: 'تم',
  rooms: ['المطبخ', 'الطعام', 'المعيشة', 'الشرفة'], drag: 'اسحب لتنظر من حولك',
  numA: 'أكثر من 900 عميل', numB: 'في أكثر من 80 دولة', start: 'أرسل لنا مخططك', demo: 'جرّب العرض مجانًا',
  send: { t: 'لنبدأ من مخططك', p: 'الرسالة مكتوبة مسبقًا، أضف مخططك فقط', mail: 'البريد الإلكتروني', close: 'إغلاق' },
  alts: ['المطبخ بواجهات من البلوط وجزيرة من الترافرتين', 'طاولة الطعام وخلفها المطبخ', 'غرفة المعيشة عند الغروب'],
};
export const testiPianta = (lang: Lang): Testi => ({ en, it, ar })[lang];
