// Private product manager. Runs only on your own computer; nothing here is published.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { CATEGORIES, slugify, problems } from '../lib.mjs';
import { build } from '../build.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 4000, PREVIEW = PORT + 1;
const file = n => path.join(ROOT, 'data', n);
const read = n => JSON.parse(fs.readFileSync(file(n), 'utf8'));
function write(n, data) {
  fs.copyFileSync(file(n), file(n + '.backup'));
  fs.writeFileSync(file(n + '.tmp'), JSON.stringify(data, null, 2));
  fs.renameSync(file(n + '.tmp'), file(n));
}
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
function sendFile(res, base, url, status = 200) {
  let f = path.join(base, decodeURIComponent(url));
  if (f !== base && !f.startsWith(base + path.sep)) return false;
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) return false;
  res.writeHead(status, { 'Content-Type': types[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(f));
  return true;
}
const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const body = req => new Promise((ok, no) => {
  const chunks = []; let size = 0;
  req.on('data', c => { size += c.length; if (size > 8e6) { no(new Error('That upload is too large.')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch { no(new Error('The request could not be read.')); } });
});

function clean(i, old) {
  const s = v => String(v ?? '').trim();
  const num = v => v === '' || v == null ? null : Number(String(v).replace(/,/g, ''));
  return {
    id: old?.id || crypto.randomUUID(), demo: !!old?.demo && !!i.demo,
    name: s(i.name), slug: slugify(i.slug || i.name), category: s(i.category),
    shortDescription: s(i.shortDescription), description: s(i.description).replace(/\r/g, ''),
    features: (i.features || []).map(s).filter(Boolean),
    specifications: Object.fromEntries(Object.entries(i.specifications || {}).map(([k, v]) => [s(k), s(v)]).filter(([k, v]) => k && v)),
    images: (i.images || []).filter(u => /^\/images\/products\/[\w-]+\.(jpg|png|webp)$/.test(u)),
    price: num(i.price), originalPrice: num(i.originalPrice), originalPriceVerified: !!i.originalPriceVerified,
    currency: s(i.currency), marketplace: s(i.marketplace),
    affiliateUrl: s(i.affiliateUrl), // stored exactly as pasted (only outer spaces removed)
    priceCheckedOn: s(i.priceCheckedOn), availability: s(i.availability), availabilityCheckedOn: s(i.availabilityCheckedOn),
    buyingNotes: s(i.buyingNotes), dateAdded: s(i.dateAdded) || new Date().toLocaleDateString('en-CA'),
    featured: !!i.featured, status: i.status === 'published' ? 'published' : 'draft',
  };
}

const local = (req, port) => [`localhost:${port}`, `127.0.0.1:${port}`].includes(req.headers.host);

http.createServer(async (req, res) => {
  try {
    if (!local(req, PORT)) return json(res, 403, { error: 'Not allowed.' });
    const url = new URL(req.url, 'http://x').pathname;
    // Writes need a custom header, which other websites cannot send to this address.
    if (req.method !== 'GET' && req.headers['x-findora'] !== '1') return json(res, 403, { error: 'Not allowed.' });

    if (url === '/api/data') return json(res, 200, { products: read('products.json'), settings: read('settings.json'), categories: CATEGORIES.map(c => c.name), previewPort: PREVIEW });

    if (url === '/api/product' && req.method === 'POST') {
      const input = await body(req), all = read('products.json');
      const i = all.findIndex(p => p.id === input.id);
      const p = clean(input, all[i]);
      const errors = problems(p, all);
      if (errors.length) return json(res, 400, { error: errors.join(' ') });
      if (i < 0) all.push(p); else all[i] = p;
      write('products.json', all);
      return json(res, 200, { product: p, build: build() });
    }
    if (url === '/api/delete' && req.method === 'POST') {
      const { id, demos } = await body(req);
      write('products.json', read('products.json').filter(p => demos ? !p.demo : p.id !== id));
      return json(res, 200, { build: build() });
    }
    if (url === '/api/image' && req.method === 'POST') {
      const { name, main, thumb, og } = await body(req);
      const base = `${slugify(name) || 'image'}-${crypto.randomBytes(3).toString('hex')}`;
      for (const [suffix, data] of [['', main], ['-thumb', thumb], ['-og', og]]) {
        const buf = Buffer.from(String(data), 'base64');
        if (buf[0] !== 0xff || buf[1] !== 0xd8) return json(res, 400, { error: 'That image could not be processed.' });
        fs.writeFileSync(path.join(ROOT, 'public/images/products', `${base}${suffix}.jpg`), buf);
      }
      return json(res, 200, { url: `/images/products/${base}.jpg` });
    }
    if (url === '/api/settings' && req.method === 'POST') {
      const i = await body(req), cur = read('settings.json');
      const siteUrl = String(i.siteUrl || '').trim().replace(/\/+$/, '');
      if (siteUrl && !/^https:\/\/[^\s/]+$/.test(siteUrl)) return json(res, 400, { error: 'Website address should look like https://yourname.netlify.app' });
      write('settings.json', { ...cur, siteUrl, instagram: String(i.instagram || '').trim().replace(/^@/, ''), contactEmail: String(i.contactEmail || '').trim(), heroImage: /^\/images\/[\w/-]+\.(jpg|png|webp)$/.test(i.heroImage) ? i.heroImage : cur.heroImage, heroAlt: String(i.heroAlt || '').trim() });
      return json(res, 200, { build: build() });
    }
    if (url === '/') return sendFile(res, path.join(ROOT, 'manager'), 'ui.html');
    if (url.startsWith('/images/') && sendFile(res, path.join(ROOT, 'public'), url)) return;
    json(res, 404, { error: 'Not found.' });
  } catch (e) { json(res, 500, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => {
  build();
  const address = `http://localhost:${PORT}`;
  console.log(`\nFindora product manager: ${address}\nWebsite preview:         http://localhost:${PREVIEW}\n\nKeep this window open while you work. Close it when you finish.\n`);
  if (!process.env.NO_OPEN) exec(`${process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open'} ${address}`);
});

http.createServer((req, res) => {
  const site = path.join(ROOT, 'site');
  try {
    if (local(req, PREVIEW) && sendFile(res, site, new URL(req.url, 'http://x').pathname)) return;
    if (!sendFile(res, site, '404.html', 404)) { res.writeHead(404); res.end(); }
  } catch { res.writeHead(400); res.end(); }
}).listen(PREVIEW, '127.0.0.1');
