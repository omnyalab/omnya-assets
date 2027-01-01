import raw from '../data/projects.json';

export type Orientation = 'vertical' | 'horizontal';
export interface Still {
  src: string;
  mobile: string;
  w: number;
  h: number;
  orientation: Orientation;
}
export interface Clip {
  desktop: string;
  mobile: string;
  poster: string;
  /** Aspect ratio when it is not 16 / 9, e.g. "9 / 16" for a vertical film. */
  ar?: string;
}
export interface Project {
  id: string;
  title: string;
  category: 'luxury' | 'real-estate';
  cover: Still;
  gallery: Still[];
  videos: Clip[];
  /** Optional, max two lines. Add it to projects.json when ready. */
  description?: string;
  /** The same two lines in Italian. */
  descriptionIt?: string;
  /** Shown on the home page. */
  featured?: boolean;
  /** Address under /work, when it differs from the id (renamed projects keep their folders). */
  slug?: string;
  /** A film with sound: plays on demand with a play button, never as a muted loop. */
  film?: boolean;
  /** false when the film has music only and no subtitles (changes the note under the player). */
  subtitles?: boolean;
  /** Film starts muted as it scrolls into view; a button turns the sound on. */
  autoplay?: boolean;
}

export const projects = raw as Project[];

export const categories: Record<Project['category'], string> = {
  luxury: 'Luxury',
  'real-estate': 'Real estate',
};

// Films with burnt-in subtitles and sound: shown only as a film on the project page.
const FILMS = new Set(['03_ca_dei_colli']);
export const isFilm = (p: Project) => FILMS.has(p.id) || p.film === true;

export const slug = (p: Project) => p.slug ?? p.id.replace(/^\d+_/, '').replace(/_/g, '-');
export const href = (p: Project) => `/work/${slug(p)}`;
export const pad = (n: number) => String(n).padStart(2, '0');
export const number = (p: Project) => pad(projects.indexOf(p) + 1);

export function deliverables(p: Project) {
  const stills = p.gallery.length + 1;
  const films = p.videos.length;
  return { stills, films };
}

// The interactive 3D demos that can sit in the work grids (I3dCard)
export type I3Id = 'kilvan' | 'house' | 'tower' | 'towers' | 'stadium' | 'waha' | 'aether' | 'ballur' | 'altaselva' | 'marina' | 'cresta' | 'sixfisher' | 'yacht' | 'train';
export type WorkItem = { p?: Project; i3?: I3Id };

// 9/12 (Nico): the work is a mix, one interactive 3D then one project of images and films, so the first screens
// show everything we make and not only the 3D. Burj Al Waha first (now with the rooms you look around), then
// The Townhall, Alta Selva, the penthouse with Davide Algranti, and so on. Out of the grids (their pages stay
// online): the old SAMAR floor (tower), the three towers (towers) and Æther, the oldest and closest to the others.
// 30/12 (Nico): Kilvan is only the free demo, not a card. Out of the grids (their pages stay online): Alta Selva, Marina Wave,
// Burj Al Ballur, the stadium and the house that goes up.
const MIX: (`3d:${I3Id}` | string)[] = [
  '3d:waha', '17_the_townhall',
  '3d:cresta', '01_penthouse_dubai',
  '05_corfu_resort',
  '24_dana',   /* DANA is vertical: it goes where the grid has a narrow place, Elvira (wide) in the wide one */
  '07_elvira_dubai',
  '25_casa_cresta',
];

/** The work in the mixed order: on the home only the featured projects, on /work every project (the rest after). */
export function workMix(onlyFeatured: boolean): WorkItem[] {
  const pool = projects.filter((p) => !onlyFeatured || p.featured);
  const out: WorkItem[] = [];
  const used = new Set<string>();
  for (const k of MIX) {
    if (k.startsWith('3d:')) { out.push({ i3: k.slice(3) as I3Id }); continue; }
    const p = pool.find((q) => q.id === k);
    if (p) { out.push({ p }); used.add(p.id); }
  }
  for (const p of pool) if (!used.has(p.id)) out.push({ p });
  return out;
}

/** DANA Maldives stays on /work, out of the pictures of the home too (Nico, 1/1/2027). */
export const NOT_HOME = new Set(['24_dana']);
/** The six works of the home, in the order Nico chose on 1/1/2027: the villa in Miami, the yacht, Burj Al Waha, The Townhall,
    Penthouse Dubai, and the newest one, the train in the desert. */
const HOME: (`3d:${I3Id}` | string)[] = ['3d:sixfisher', '3d:yacht', '3d:waha', '17_the_townhall', '01_penthouse_dubai', '3d:train'];
export function homeMix(): WorkItem[] {
  return HOME.map((k) => (k.startsWith('3d:') ? { i3: k.slice(3) as I3Id } : { p: projects.find((p) => p.id === k)! })).filter((it) => it.i3 || it.p);
}

/** The filters of /work (Nico, 1/1/2027): what we made, not the market. A work with both goes in both. */
export type Kind = 'images' | 'interactive';
// projects of images and films whose own page also opens an interactive 3D
const ALSO_3D = new Set<string>([]);
export const kinds = (p: Project): Kind[] => (ALSO_3D.has(p.id) ? ['images', 'interactive'] : ['images']);
