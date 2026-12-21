/*
  LOCKED CONTENT
  The details of the games and 3D work are not stored in readable form
  anywhere on this site or in its GitHub repository. They sit in vault/,
  encrypted with AES-256 (the same kind of encryption banks use), and the
  key is made from the password. Without the password, the files are noise,
  for people, search engines and AI scrapers alike.

  vault/data.js     the locked text, plus the list of locked media files
  vault/<id>.js     one locked media file each (video, image, 3D model)

  After the right password is typed, the key is remembered on that device
  (localStorage), so visitors only type it once. "lock" forgets it again.
  The vault files are made by tools/lock.mjs (see README).
*/
(() => {
  const V = window.VAULT = window.VAULT || {};
  const enc = new TextEncoder(), dec = new TextDecoder();
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const text = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const files = {}, waiting = {}, ready = [];
  let urls = {}, secret = null, busy = null;
  const store = () => V.data && 'vault-key:' + V.data.salt;

  // vault/<id>.js files call this when they load
  V.file = (id, iv, ct) => { files[id] = [iv, ct]; if (waiting[id]) waiting[id](); };
  const fetchFile = id => new Promise((res, rej) => {
    if (files[id]) return res();
    waiting[id] = res;
    const s = document.createElement('script');
    s.src = 'vault/' + id + '.js'; s.onerror = rej;
    document.head.append(s);
  });
  const open = (key, iv, ct) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, key, bytes(ct));
  async function derive(pw) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(V.data.salt), iterations: V.data.iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  // decrypts the text, then every media file (in parallel) into a temporary in-memory address (blob: URL)
  async function start(key) {
    const s = JSON.parse(dec.decode(await open(key, V.data.iv, V.data.ct)));
    await Promise.all(Object.entries(s.media || {}).map(async ([path, [id, type]]) => {
      await fetchFile(id);
      const buf = await open(key, ...files[id]); delete files[id];
      // model-viewer recognises lighting files by their ending, so .hdr keeps it after a # (ignored when loading)
      urls[path] = URL.createObjectURL(new Blob([buf], { type })) + (/\.hdr$/i.test(path) ? '#.hdr' : '');
    }));
    secret = s;
    ready.splice(0).forEach(f => f(s));
    document.documentElement.classList.add('unlocked');
    return s;
  }

  // true while nothing has been unlocked (or there is no vault at all)
  V.locked = () => !secret;
  // run fn once the content is unlocked (right away if it already is)
  V.ready = fn => secret ? fn(secret) : ready.push(fn);
  // try the password; resolves true/false
  V.unlock = async pw => {
    if (!V.data || busy) return false;
    busy = 1;
    try {
      const key = await derive(pw);
      await start(key);
      try { localStorage.setItem(store(), text(await crypto.subtle.exportKey('raw', key))); } catch (e) {}
      return true;
    } catch (e) { return false; } finally { busy = null; }
  };
  // a returning visitor: use the key remembered on this device
  V.auto = async () => {
    let k; try { k = V.data && localStorage.getItem(store()); } catch (e) {}
    if (!k) return false;
    document.documentElement.classList.add('unlocking');
    try { await start(await crypto.subtle.importKey('raw', bytes(k), 'AES-GCM', false, ['decrypt'])); return true; }
    catch (e) { try { localStorage.removeItem(store()); } catch (x) {} return false; }
    finally { document.documentElement.classList.remove('unlocking'); }
  };
  // forget the key on this device and show the locked page again
  V.lock = () => { try { Object.keys(localStorage).filter(k => k.startsWith('vault-key:')).forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); };
  // put the unlocked details into SITE: each locked list item is matched by its id
  V.merge = site => Object.entries((secret && secret.merge) || {}).forEach(([k, add]) => {
    if (Array.isArray(site[k])) site[k].forEach(x => { if (x.id in add) Object.assign(x, add[x.id]); });
    else site[k] = Object.assign(site[k] || {}, add);
  });
  // swaps "media/..." paths in a piece of HTML for the decrypted files
  V.swap = html => { Object.keys(urls).sort((a, b) => b.length - a.length).forEach(p => { html = html.split(p).join(urls[p]); }); return html; };
  V.url = p => urls[p] || p;

  // the password box. Any number can be on a page; unlocking one unlocks all
  V.form = (what = 'details') => !V.data ? '' : `<form class="vault" autocomplete="off" novalidate>
    <p class="vault-note"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="7" width="11" height="7.5" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>The ${what} are encrypted. Type the password to see them.</p>
    <div class="vault-row"><label><span>$ decrypt</span><input type="password" name="pw" placeholder="password" aria-label="password" autocomplete="current-password"></label><button type="submit">unlock</button></div>
    <output aria-live="polite"></output></form>`;
  // stand-in for hidden content: blurred filler (random characters, never the real text) with a label,
  // and an explanation that pops up on hover (or tap). type "media" = a picture-sized box, "text" = a few lines
  const TIP = V.data ? 'This content is hidden until the correct password is entered to protect the projects against AI scrapers' : 'This content is hidden to protect the projects against AI scrapers';
  const LABEL = V.data ? 'Hidden: Password required' : 'Hidden';
  const filler = n => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz      '[Math.random() * 32 | 0]).join('');
  V.hidden = (type = 'media') => `<div class="hidden-box ${type}" tabindex="0" role="note" aria-label="${LABEL}. ${TIP}">
    <div class="hb-blur" aria-hidden="true">${type === 'media' ? '<i></i><i></i><i></i>' : ''}<p>${filler(type === 'media' ? 90 : 120)}</p></div>
    <span class="hb-lbl" aria-hidden="true"><svg viewBox="0 0 16 16"><rect x="2.5" y="7" width="11" height="7.5" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>${LABEL}</span>
    <span class="hb-tip" aria-hidden="true">${TIP}</span></div>`;
  V.lockBtn = () => `<p class="vault-open"><span>decrypted on this device</span><button type="button" data-vault-lock>lock</button></p>`;
  document.addEventListener('submit', async e => {
    const f = e.target.closest('form.vault'); if (!f) return;
    e.preventDefault();
    const pw = f.pw.value, out = f.querySelector('output');
    if (!pw) { out.textContent = 'type the password first'; return; }
    if (!V.data) { out.textContent = 'nothing to unlock yet'; return; }
    f.classList.add('busy'); out.textContent = 'decrypting...';
    const ok = await V.unlock(pw);
    f.classList.remove('busy');
    if (!ok) { out.textContent = 'wrong password'; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); f.pw.select(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-vault-lock]')) V.lock(); });
})();
