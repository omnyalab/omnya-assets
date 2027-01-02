// The short words of the new Learn. Names, prices, lists and links stay in lib/learn.ts and components/Shelf27.ts
import type { Lang } from '../../i18n';

const en = {
  h: ['Learn how', 'we do it'],
  line: 'We make interactive 3D, photos and films that sell buildings. Learn to make them in three ways',
  ways: [
    { to: '#books', go: 'See them', name: 'Playbooks', what: 'Our steps and prompts in three PDFs', from: 'from' },
    { to: '#lessons', go: 'See how', name: 'Private lessons', what: 'One to one with us, on your own project', from: 'from' },
    { to: '#club', go: 'See inside', name: 'Community', what: 'A new course every week, with our files', from: 'on', price: ['$9', 'a month'] },
  ],
  turn: 'Turn it',
  touch: 'Touch a book to open it',
  books: ['Playbooks', 'the method in three PDFs'],
  save: 'you save',
  buyAll: 'Buy all three',
  one: 'Or take one',
  for: 'For',
  back: 'Or all three for',
  // what each playbook gives you, one line each (the long list is in i18n, learn.books)
  inside: {
    'white-to-real': ['Prepare your model, or start from measurements only', 'The 8 things to name in every interior', 'The check we run before an image leaves the studio', 'What to charge, from our own price list'],
    reel: ['Pick a format that has already won', 'The first second, with hooks and their views', 'The 3D, the photos, the clips and the edit', 'Your first 7 days, and how views become money'],
    'before-it-exists': ['The 8 images and the 30-second film you need', 'The website where buyers choose their floor', 'A brief you fill in once, for any studio', 'What it really costs'],
  } as Record<string, string[]>,
  lessons: ['Private lessons', 'on your own project'],
  get: 'You leave with',
  note: 'Online, in English or Italian',
  say: [
    'The steps, prompts and prices we use on our own projects, written so you can follow them by yourself',
    'One to one with us, online. Bring your project and we work on it together',
    'Our group on Skool, where you learn to make towers, villas and films like ours, one course at a time',
  ],
  join: 'Join the community',
  club: ['Our community', 'The 3D Future'],
  clubItems: ['A new course every week', 'Our files and prompts', 'People who build with you'],
  stage: 'A table with an open book, a small model of our Kilvan tower rising from its pages, our three playbooks, a laptop and a phone',
};

const it: typeof en = {
  h: ['Impara come', 'lo facciamo'],
  line: 'Facciamo 3D interattivi, foto e video che vendono edifici. Impari a farli in tre modi',
  ways: [
    { to: '#books', go: 'Guardali', name: 'Playbook', what: 'I nostri passaggi e prompt in tre PDF', from: 'da' },
    { to: '#lessons', go: 'Vedi come', name: 'Lezioni private', what: 'Tu e noi, sul tuo progetto', from: 'da' },
    { to: '#club', go: 'Guarda', name: 'Community', what: 'Un corso nuovo ogni settimana, coi nostri file', from: 'su', price: ['9 $', 'al mese'] },
  ],
  turn: 'Girala',
  touch: 'Tocca un libro per aprirlo',
  books: ['Playbook', 'il metodo in tre PDF'],
  save: 'risparmi',
  buyAll: 'Compra tutti e tre',
  one: 'Oppure prendine uno',
  for: 'Per',
  back: 'Oppure tutti e tre a',
  inside: {
    'white-to-real': ['Prepari il modello, o parti solo dalle misure', 'Le 8 cose da nominare in ogni interno', 'Il controllo che facciamo prima di mandare un’immagine', 'Quanto farla pagare, dal nostro listino'],
    reel: ['Scegli un formato che ha già vinto', 'Il primo secondo, coi ganci e le loro views', 'Il 3D, le foto, le clip e il montaggio', 'I tuoi primi 7 giorni, e come le views diventano soldi'],
    'before-it-exists': ['Le 8 immagini e il video da 30 secondi che servono', 'Il sito dove chi compra sceglie il piano', 'Un brief da compilare una volta, per qualsiasi studio', 'Quanto costa davvero'],
  },
  lessons: ['Lezioni private', 'sul tuo progetto'],
  get: 'Ti porti a casa',
  note: 'Online, in italiano o in inglese',
  say: [
    'I passaggi, i prompt e i prezzi che usiamo nei nostri progetti, scritti per seguirli da solo',
    'Una lezione solo per te, online. Porti il tuo progetto e ci lavoriamo insieme',
    'Il nostro gruppo su Skool, dove impari a fare torri, ville e video come i nostri, un corso alla volta',
  ],
  join: 'Entra nella community',
  club: ['La nostra community', 'The 3D Future'],
  clubItems: ['Un corso nuovo ogni settimana', 'I nostri file e prompt', 'Persone che costruiscono con te'],
  stage: 'Un tavolo con un libro aperto, dalle pagine sale un plastico della nostra torre Kilvan, poi i tre playbook, un portatile e un telefono',
};

export const testiLearn = (lang: Lang) => (lang === 'it' ? it : en);
