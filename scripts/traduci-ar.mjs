// 6/12 (Nico, S3): the Arabic site is made automatically from the English one.
// This script reads every sentence of the English dictionary (src/i18n/index.ts), finds the ones that have no Arabic yet
// in src/i18n/ar.json (keyed by the English text, so a changed sentence counts as new) and translates only those with
// Claude. Sentences that are gone from the English are dropped. A sentence with no Arabic simply stays in English on
// the Arabic pages, so the site always works.
// It runs before every build (package.json prebuild). It never stops a build: no key, no network or a bad answer only
// means those sentences stay in English. Run it locally (node scripts/traduci-ar.mjs) and commit ar.json to keep them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FILE = path.join(ROOT, 'src/i18n/ar.json');
const MODEL = process.env.AR_MODEL || 'claude-opus-5-5';
const BATCH = 60;

// the labels the WhatsApp bot reads at the start of a prefilled message stay in English (Aurora sorts chats by them)
const LABEL = /^((?:Project|Support|Club|Lesson|Guide) · )/;

// only real words: no prices or numbers alone, no links, mails, codes or file names (a plain word like 'prices' is text)
const isText = (s) => /\p{L}{2}/u.test(s) && !/^\S+@\S+$/.test(s) && !/^(https?:|\/|#|mailto:|tel:)/.test(s) && !(/^[a-z0-9_.\-/]+$/.test(s) && /[_./\d-]/.test(s));

async function main() {
  const { dict, arSources, AR_SEP } = await import('../src/i18n/index.ts');
  // plus the project descriptions (src/data/projects.json), shown on /ar/work/<project>
  let projects = [];
  try { projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/projects.json'), 'utf8')); } catch {}
  const all = [...new Set([...arSources(dict.en), ...projects.map((p) => p.description).filter(Boolean)])].filter(isText);
  let have = {};
  try { have = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  const keep = Object.fromEntries(all.filter((s) => have[s]).map((s) => [s, have[s]]));
  const missing = all.filter((s) => !keep[s]);
  console.log(`traduci-ar: ${all.length} sentences, ${Object.keys(keep).length} in Arabic, ${missing.length} to translate`);
  if (missing.length && process.env.ANTHROPIC_API_KEY) {
    let Anthropic;
    try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); } catch { console.log('traduci-ar: no SDK, they stay in English'); }
    const client = Anthropic && new Anthropic();
    for (let i = 0; client && i < missing.length; i += BATCH) {
      const part = missing.slice(i, i + BATCH);
      const src = Object.fromEntries(part.map((s, j) => [String(j), s.replace(LABEL, '')]));
      try {
        const r = await client.messages.create({
          model: MODEL,
          max_tokens: 16000,
          system: [
            'You translate the website of Omnya Lab, a studio that makes interactive 3D sales websites, photorealistic renderings and films for real estate developers, into Modern Standard Arabic for developers, brokers and buyers in the UAE and Saudi Arabia.',
            'Write natural, premium, short marketing Arabic, as a top Gulf real estate brand would. Never word for word.',
            'Keep 3D, 4K and 1:1 in Latin letters. Keep exactly as they are: brand and project names (Omnya Lab, Omnya Gallery, The 3D Future, Burj Al Waha, Æther, Claude, Higgsfield, WhatsApp, Instagram), but write Venice as البندقية and Dubai as دبي, prices with € and every number (Western digits 0-9), placeholders in braces like {name} or {price}, emojis, line breaks, and symbols like · * ** ★ → ×.',
            'A text with " ‖ " is one title split in two halves (the second half is shown in grey right after the first): translate it as one natural Arabic phrase and put " ‖ " exactly once where it splits best, with words on both sides.',
            'Return only a JSON object with the same keys and the Arabic text as values.',
          ].join(' '),
          messages: [{ role: 'user', content: JSON.stringify(src) }],
        });
        const text = r.content.map((c) => c.text || '').join('');
        const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
        part.forEach((s, j) => {
          const a = json[String(j)];
          if (typeof a !== 'string' || !a.trim()) return;
          // a split title keeps its two halves
          if (s.includes(AR_SEP) && (a.split(AR_SEP).length !== 2 || a.split(AR_SEP).some((h) => !h.trim()))) { console.log('traduci-ar: kept in English (title not in two halves):', s.slice(0, 60)); return; }
          // the same placeholders, prices and numbers, or it stays in English
          // 3D, 4K, 1:1 are names, not amounts; prices may come as €69 or 69 €
          const marks = (x) => (x.replace(/\b\d+[DK]\b|\b1:1\b/g, '').match(/\{\w+\}|\d[\d.,]*\d|\d/g) || []).map((m) => m.replace(/[.,]/g, '')).sort().join('|');
          if (marks(a) !== marks(s.replace(LABEL, ''))) { console.log('traduci-ar: kept in English (numbers changed):', s.slice(0, 60)); return; }
          keep[s] = (s.match(LABEL)?.[1] || '') + a;
        });
        console.log(`traduci-ar: ${Math.min(i + BATCH, missing.length)}/${missing.length}`);
      } catch (e) {
        console.log('traduci-ar: one batch stays in English:', String(e?.message || e).slice(0, 160));
      }
    }
  } else if (missing.length) console.log('traduci-ar: no ANTHROPIC_API_KEY here, they stay in English');
  const sorted = Object.fromEntries(Object.keys(keep).sort().map((k) => [k, keep[k]]));
  fs.writeFileSync(FILE, JSON.stringify(sorted, null, 1) + '\n');
}

main().catch((e) => console.log('traduci-ar: skipped,', String(e?.message || e).slice(0, 200)));
