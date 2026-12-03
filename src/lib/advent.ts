// 1/12/2026 (Nico): the Omnya Advent calendar on /gift. One door a day at midnight Rome, from 1 to 24 December, no email.
// Doors 1-21 are glass baubles with one of our projects inside (public/advent/b), 22-24 the gifts under the tree.
// 1/12 (Nico: «le guide gratis col cazzo: più della gratis, meno della Full»): every gift is a real chapter of a paid guide
// (Full guides, playbooks, prompt files), a PDF with a Christmas cover and a last page that leads to the Christmas offer. The calendar closes on 26 December.
export type Door = { day: number; img?: string; card?: string; title?: string; what?: string; href?: string; cta?: string };

export const ADVENT_END = '2026-12-26T00:00:00+01:00';

const B = (n: number) => `/advent/b/p${String(((n - 1) % 14) + 1).padStart(2, '0')}.webp`;

export const DOORS: Door[] = [
  { day: 1, img: B(1), card: '/advent/d01.webp', title: 'Lessons 01 and 02 of 3D AI Mastery', what: 'The first two lessons of our full course, word for word: the empty scene, and your subject in real measures.', href: '/advent/gifts/day-01-3d-ai-mastery-lessons-01-02.pdf', cta: 'Download the lessons' },
  { day: 2, img: B(2), title: 'The 8 things', what: 'Chapter 02 of Playbook 01: Casa Cresta, the eight things that turn a 3D into a photo clients pay for.', href: '/advent/gifts/day-02-playbook-01-the-8-things.pdf', cta: 'Download the chapter' },
  { day: 3, img: B(3), title: 'The stadium in code', what: 'Chapter 01 of the Full Stadium guide: the whole bowl in three.js in real metres, prompt 01 word for word.', href: '/advent/gifts/day-03-full-stadium-the-stadium-in-code.pdf', cta: 'Download the chapter' },
  { day: 4, img: B(4), title: 'Copy a format that already won', what: 'Chapter 01 of Playbook 02, how to go viral in days, not years.', href: '/advent/gifts/day-04-playbook-02-copy-a-format-that-already-won.pdf', cta: 'Download the chapter' },
  { day: 5, img: B(5), title: 'The checklist before every delivery', what: 'The whole checklist we run before we send anything to a client.' },
  { day: 6, img: B(6), title: 'Classes and seats', what: 'Chapter 02 of the Full Plane guide.' },
  { day: 7, img: B(7), title: 'The words', what: 'Chapter 03 of Playbook 01: the words we never write, and what goes in their place.' },
  { day: 8, img: B(8), title: 'A room', what: 'Section 01 of the full prompt files.' },
  { day: 9, img: B(9), title: 'The Colosseum in real metres', what: 'A chapter of the Full Rome guide.' },
  { day: 10, img: B(10), title: 'The first second is the whole reel', what: 'Chapter 02 of Playbook 02.' },
  { day: 11, img: B(11), title: 'The mother photo', what: 'A chapter of the Full Riyadh guide.' },
  { day: 12, img: B(12), title: 'The fog, the water and the light', what: 'A chapter of the Full Towers guide.' },
  { day: 13, img: B(13), title: 'Light, camera, materials', what: 'Chapter 04 of Playbook 01.' },
  { day: 14, img: B(14), title: 'The tower photo', what: 'Every prompt word for word, from the Full Tower guide.' },
  { day: 15, img: B(15), title: 'The phases, backwards', what: 'A chapter of the Full Build guide.' },
  { day: 16, img: B(16), title: 'Build it without a render farm', what: 'Chapter 03 of Playbook 02.' },
  { day: 17, img: B(17), title: 'The real map from OpenStreetMap', what: 'A chapter of the Full Miami guide.' },
  { day: 18, img: B(18), title: 'The 8 images and the 30-second film', what: 'Chapter 01 of Playbook 03, the launch kit that sells a tower.' },
  // 1/12 sera (Nico: «togli Omnya City»): day 19 is a chapter of the Full Burj Al Waha guide, no more City
  { day: 19, img: B(19), title: 'The rooms inside floor 11B', what: 'Chapter 04 of the Full Burj Al Waha guide: living, kitchen and master suite.' },
  { day: 20, img: B(20), title: 'The formula for clips', what: 'Section 04 of the full prompt files.' },
  { day: 21, img: B(21), title: 'Choose your floor', what: 'Chapter 02 of Playbook 03: the website that sells the floors.' },
  { day: 22, title: 'The edit that keeps them watching', what: 'Chapter 04 of Playbook 02.' },
  { day: 23, title: 'Make it look right', what: 'Lesson 03 of 3D AI Mastery.' },
  { day: 24, title: 'The big one', what: 'Our biggest gift, on Christmas Eve.' },
];

export const opensAt = (day: number) => `2026-12-${String(day).padStart(2, '0')}T00:00:00+01:00`;
