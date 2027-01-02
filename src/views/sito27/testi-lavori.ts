// One plain line under every work of /work (1/1/2027, Nico): what it is and what we made. Facts only from projects.json
// (description, number of pictures and films) and from what the pictures show. Keyed by project id.
import type { Lang } from '../../i18n';
type Testi = Record<string, string>;
const en: Testi = {
  '17_the_townhall': 'The old town hall of Vidor becoming a five-star hotel, 14 images and a film that show it finished',
  '01_penthouse_dubai': 'A penthouse facing the skyline, 9 images and 2 films made in two days',
  '16_samar': 'A residential tower in Dubai Marina, 23 images and a film of the homes and the view',
  '05_corfu_resort': 'A resort on Corfu, 24 images and a 90-second film before the first stone',
  '07_elvira_dubai': 'The lobby and the work lounges, 5 images and a film',
  '04_forest_house': 'A house among the redwoods, 8 images from the fireplace to the pool',
  '18_residence_77': 'Three towers by the water, 5 images made from a rough 3D',
  '25_casa_cresta': 'A house we imagined on a hillside in Los Angeles, 11 images from the pool to the living room',
  '03_ca_dei_colli': 'A farmhouse with a pool above the Prosecco hills, 8 images and a film',
  '02_villa_cape_town': 'A stone villa facing the ocean, 8 images and 3 films',
  '11_naoshima_house': 'A concrete house on the shore, 7 images and a film',
  '24_dana': 'A resort we imagined in the Maldives, 13 images among palms and water',
  '08_cavista_dubai': 'A rooftop restaurant with its dining rooms, 7 images',
  '09_alma_residence': 'A family home in the afternoon light, 5 images',
  '13_alchimia_spaces': 'Living rooms and a bedroom with lit wall panels, 5 images',
  '12_seaview_suites': 'A suite open onto the sea, 6 images from day to evening',
};
const it: Testi = {
  '17_the_townhall': 'L’ex municipio di Vidor che diventa un hotel cinque stelle, 14 immagini e un video che lo mostrano finito',
  '01_penthouse_dubai': 'Un attico davanti allo skyline, 9 immagini e 2 video fatti in due giorni',
  '16_samar': 'Una torre residenziale a Dubai Marina, 23 immagini e un video delle case e della vista',
  '05_corfu_resort': 'Un resort a Corfù, 24 immagini e un video di 90 secondi prima della prima pietra',
  '07_elvira_dubai': 'La hall e le sale di lavoro, 5 immagini e un video',
  '04_forest_house': 'Una casa tra le sequoie, 8 immagini dal camino alla piscina',
  '18_residence_77': 'Tre torri sull’acqua, 5 immagini fatte da un 3D grezzo',
  '25_casa_cresta': 'Una casa che abbiamo immaginato su una collina di Los Angeles, 11 immagini dalla piscina al salotto',
  '03_ca_dei_colli': 'Un casale con piscina sulle colline del Prosecco, 8 immagini e un video',
  '02_villa_cape_town': 'Una villa in pietra davanti all’oceano, 8 immagini e 3 video',
  '11_naoshima_house': 'Una casa di cemento sulla riva, 7 immagini e un video',
  '24_dana': 'Un resort che abbiamo immaginato alle Maldive, 13 immagini tra palme e acqua',
  '08_cavista_dubai': 'Un ristorante in terrazza con le sue sale, 7 immagini',
  '09_alma_residence': 'Una casa di famiglia nella luce del pomeriggio, 5 immagini',
  '13_alchimia_spaces': 'Salotti e una camera con le pareti illuminate, 5 immagini',
  '12_seaview_suites': 'Una suite aperta sul mare, 6 immagini dal giorno alla sera',
};
const ar: Testi = {
  '17_the_townhall': 'مبنى بلدية فيدور القديم يتحوّل إلى فندق من خمس نجوم، 14 صورة وفيلم يعرضانه مكتملًا',
  '01_penthouse_dubai': 'بنتهاوس أمام أفق المدينة، 9 صور وفيلمان في يومين',
  '16_samar': 'برج سكني في دبي مارينا، 23 صورة وفيلم للمنازل والإطلالة',
  '05_corfu_resort': 'منتجع في كورفو، 24 صورة وفيلم مدته 90 ثانية قبل وضع حجر الأساس',
  '07_elvira_dubai': 'الردهة وصالات العمل، 5 صور وفيلم',
  '04_forest_house': 'منزل بين أشجار السيكويا، 8 صور من المدفأة إلى المسبح',
  '18_residence_77': 'ثلاثة أبراج على الماء، 5 صور من نموذج ثلاثي الأبعاد بسيط',
  '25_casa_cresta': 'منزل تخيّلناه على تلة في لوس أنجلوس، 11 صورة من المسبح إلى غرفة المعيشة',
  '03_ca_dei_colli': 'بيت ريفي مع مسبح فوق تلال البروسيكو، 8 صور وفيلم',
  '02_villa_cape_town': 'فيلا حجرية أمام المحيط، 8 صور و3 أفلام',
  '11_naoshima_house': 'منزل خرساني على الشاطئ، 7 صور وفيلم',
  '24_dana': 'منتجع تخيّلناه في المالديف، 13 صورة بين النخيل والماء',
  '08_cavista_dubai': 'مطعم على السطح مع صالاته، 7 صور',
  '09_alma_residence': 'منزل عائلي في ضوء العصر، 5 صور',
  '13_alchimia_spaces': 'صالات وغرفة نوم بجدران مضاءة، 5 صور',
  '12_seaview_suites': 'جناح مفتوح على البحر، 6 صور من النهار إلى المساء',
};
export const testiLavori = (lang: Lang): Testi => ({ en, it, ar })[lang];
/** Who we made some of the works with (1/1/2027, Nico's words). Keys: project id, or the id of the 3D. */
export const insieme: Record<Lang, string> = { en: 'In collaboration with', it: 'In collaborazione con', ar: 'بالتعاون مع' };
const algranti = { name: 'Davide Algranti', ar: 'دافيدي ألغرانتي', url: 'https://davidealgranti.com/' };
export const conChi: Record<string, { name: string; ar?: string; url?: string }> = {
  waha: { name: 'Modus Interiors', url: 'https://www.modusinteriors.com/' },
  '01_penthouse_dubai': algranti, '07_elvira_dubai': algranti, '05_corfu_resort': algranti, '08_cavista_dubai': algranti,
  '09_alma_residence': { name: 'Alma Studio' },
};
/** The 3Ds that are only on /work (1/1/2027, Nico): the yacht you cross while you scroll, the train in the desert and the 2034 stadium. */
type Voce = { name: string; text: string; alt: string };
export const tre3d: Record<string, { href: string } & Record<Lang, Voce>> = {
  yacht: {
    href: '/demo/aurum-yacht/',
    en: { name: 'Aurum', text: 'Scroll through a yacht, from the glass pool to the bedroom and back out to sea', alt: 'A white yacht on a pink sea at sunset, the camera flying around it and in through the salon' },
    it: { name: 'Aurum', text: 'Attraversi uno yacht scorrendo, dalla piscina di vetro alla camera e poi di nuovo in mare', alt: 'Uno yacht bianco sul mare rosa al tramonto, la camera gli vola attorno ed entra nel salone' },
    ar: { name: 'Aurum', text: 'تجوّل في يخت بالتمرير، من المسبح الزجاجي إلى غرفة النوم ثم إلى البحر من جديد', alt: 'يخت أبيض على بحر وردي عند الغروب، والكاميرا تدور حوله وتدخل إلى الصالون' },
  },
  train: {
    href: '/demo/desert-train/',
    en: { name: 'Dream of the Desert', text: 'Pick a class, take your seat and look around a train crossing the desert', alt: 'A white train crossing a red desert at sunset, the camera rising above the carriages and going down to a seat' },
    it: { name: 'Dream of the Desert', text: 'Scegli la classe, ti siedi e ti guardi intorno in un treno che attraversa il deserto', alt: 'Un treno bianco nel deserto rosso al tramonto, la camera sale sopra le carrozze e scende fino a un posto' },
    ar: { name: 'Dream of the Desert', text: 'اختر الدرجة واجلس في مقعدك وانظر حولك في قطار يعبر الصحراء', alt: 'قطار أبيض يعبر صحراء حمراء عند الغروب، والكاميرا ترتفع فوق العربات ثم تنزل إلى أحد المقاعد' },
  },
  stadium2034: {
    href: '/demo/stadium-2034/',
    en: { name: 'Stadium 2034', text: 'Pick a stand, a block and your seat in Riyadh, and see the pitch from there', alt: 'A stone stadium in Riyadh at dusk, the camera flying over the roof and down to the stands' },
    it: { name: 'Stadio 2034', text: 'Scegli tribuna, blocco e posto a Riyadh, e vedi il campo da lì', alt: 'Uno stadio di pietra a Riyadh al tramonto, la camera vola sopra il tetto e scende fino alle tribune' },
    ar: { name: 'ملعب 2034', text: 'اختر المدرج والقطاع والمقعد في الرياض، وشاهد أرض الملعب من مكانك', alt: 'ملعب حجري في الرياض عند الغروب، والكاميرا تحلّق فوق السقف ثم تنزل إلى المدرجات' },
  },
};
