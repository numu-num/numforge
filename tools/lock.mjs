// Encrypts the locked content for the website.
//
//   node tools/lock.mjs
//
// Reads   private/secret.json   the locked text (never commit this folder)
//         private/media/        the locked media files
// Writes  vault/                the encrypted copies, which are safe to publish
//
// The password comes from the VAULT_PASSWORD environment variable, or is asked for.
// Needs Node.js 18 or newer. Run it from the site's folder.
import { webcrypto as crypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const SRC = 'private', OUT = 'vault', ITER = 600000;
const types = { mp4: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', hdr: 'application/octet-stream' };
const b64 = u => Buffer.from(u).toString('base64');
const rand = n => crypto.getRandomValues(new Uint8Array(n));

async function ask(q) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(r => rl.question(q, a => { rl.close(); r(a); }));
}
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

const pw = process.env.VAULT_PASSWORD || await ask('password: ');
if (!pw) { console.error('no password given'); process.exit(1); }
const secret = JSON.parse(fs.readFileSync(path.join(SRC, 'secret.json'), 'utf8'));

const salt = rand(16);
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const seal = async data => { const iv = rand(12); return [b64(iv), b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data))]; };

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
const media = {};
const mdir = path.join(SRC, 'media');
for (const f of fs.existsSync(mdir) ? walk(mdir) : []) {
  const rel = path.relative(SRC, f).split(path.sep).join('/');           // e.g. media/clip.mp4
  const id = Buffer.from(rand(9)).toString('hex');                       // random name: says nothing about the file
  const [iv, ct] = await seal(fs.readFileSync(f));
  fs.writeFileSync(path.join(OUT, id + '.js'), `VAULT.file("${id}","${iv}","${ct}");\n`);
  media[rel] = [id, types[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'];
  console.log('locked', rel);
}
const [iv, ct] = await seal(new TextEncoder().encode(JSON.stringify({ merge: secret, media })));
fs.writeFileSync(path.join(OUT, 'data.js'), `(window.VAULT=window.VAULT||{}).data=${JSON.stringify({ v: 1, salt: b64(salt), iter: ITER, iv, ct })};\n`);
console.log(`done: ${Object.keys(media).length} files + text in ${OUT}/`);
