// node scripts/cifra-opus.mjs <guide.pdf> [name on disk]: puts a paid PDF in the repo closed (the repository is public).
// It writes private/learn/en/<name>.enc the way api/file.js opens it (AES-256-GCM: 12 bytes iv, 16 bytes tag, then the data), opens it
// again and compares it with the original. The key is LEARN_BOX_KEY (Vercel) or ~/.config/omnya-learn/box.key here, never printed.
import { readFile, writeFile, rename, stat, unlink } from 'node:fs/promises';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const no = (m) => { console.error('NO: ' + m); process.exit(1); };
const [src, name = 'opus-5-6-mastery.pdf'] = process.argv.slice(2);
if (!src) no('node scripts/cifra-opus.mjs <guide.pdf>');
if (!/^[a-z0-9-]+\.pdf$/.test(name)) no('bad name on disk');
const hex = (process.env.LEARN_BOX_KEY || (await readFile(join(homedir(), '.config/omnya-learn/box.key'), 'utf8').catch(() => ''))).trim();
if (!/^[0-9a-f]{64}$/.test(hex)) no('no key');
const key = Buffer.from(hex, 'hex'), sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16);

const pdf = await readFile(src);
if (pdf.subarray(0, 5).toString() !== '%PDF-' || !pdf.subarray(-2048).includes('%%EOF')) no('this is not a whole PDF');
if (pdf.length > 95e6) no('over 95 MB, GitHub does not take it');

const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv), data = Buffer.concat([c.update(pdf), c.final()]);
const out = fileURLToPath(new URL(`../private/learn/en/${name}.enc`, import.meta.url)), tmp = out + '.new';
await writeFile(tmp, Buffer.concat([iv, c.getAuthTag(), data]));

const box = await readFile(tmp);
let back;
try {
  const d = createDecipheriv('aes-256-gcm', key, box.subarray(0, 12)).setAuthTag(box.subarray(12, 28));
  back = Buffer.concat([d.update(box.subarray(28)), d.final()]);
} catch (e) { await unlink(tmp); no('it does not open again'); }
if (!back.equals(pdf)) { await unlink(tmp); no('it opens but it is not the same file'); }
await rename(tmp, out);
console.log(`OK ${name}.enc, ${((await stat(out)).size / 1e6).toFixed(1)} MB, opens again and is the same file (sha256 ${sha(back)})`);
