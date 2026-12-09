// Turns data/ + public/ into the finished website in site/.  Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, slugify, problems } from './lib.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DISCLOSURE = 'Findora participates in affiliate marketing programs. We may earn a commission when you purchase through certain links, at no additional cost to you.';
const PRICE_NOTE = 'Prices can change, shipping fees may vary and availability depends on the marketplace. Check the final price and delivery details before you buy.';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n, cur) => {
  const num = n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  return cur === 'PKR' ? `Rs ${num}` : cur === 'USD' ? `US$ ${num}` : `${cur} ${num}`;
};
const date = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const discount = p => p.originalPriceVerified && p.price && p.originalPrice > p.price ? Math.floor((p.originalPrice - p.price) * 100 / p.originalPrice) : 0;

export function build() {
  const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
  const warnings = [];
  let settings;
  try {
    settings = read('settings.json');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    settings = {
      siteUrl: '',
      instagram: 'findora.pk',
      contactEmail: '',
      heroImage: '/images/site/hero.jpg',
      heroAlt: 'Desk lamp, kettle, earbuds and a tote bag arranged on a table',
    };
    warnings.push('Settings file is missing; default settings were used.');
  }
  const all = read('products.json');
  const siteUrl = (settings.siteUrl || process.env.URL || '').replace(/\/+$/, '');
  const products = all.filter(p => p.status === 'published').filter(p => {
    const e = problems(p, all);
    if (e.length) warnings.push(`"${p.name}" was left out: ${e.join(' ')}`);
    return !e.length;
  }).sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
  if (!siteUrl) warnings.push('Website address is not set, so social previews and the sitemap are incomplete. Add it under Settings.');

  const OUT = path.join(ROOT, 'site');
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });

  const exists = u => fs.existsSync(path.join(ROOT, 'public', u));
  const variant = (u, v) => { const x = u.replace(/(\.\w+)$/, `-${v}$1`); return exists(x) ? x : u; };
  const abs = u => siteUrl + u;
  const version = Date.now().toString(36);
  const hasDemo = products.some(p => p.demo);
  const ig = `https://www.instagram.com/${encodeURIComponent(settings.instagram)}/`;
  const font = n => fs.existsSync(path.join(ROOT, 'public/assets/fonts', n + '.woff2')) ? n + '.woff2' : n + '.woff';
  const sitemap = [];

  const logo = '<a class="logo" href="/" aria-label="Findora home">findora<span>.</span></a>';
  const nav = [['/', 'Home'], ['/products/', 'All products'], ['/categories/', 'Categories'], ['/trending/', 'Trending finds'], ['/about/', 'About']];

  function page(url, { title, description, body, image = '/images/site/og-default.jpg', type = 'website', noindex = false, file }) {
    const full = url === '/' ? 'Findora: Discover, compare, shop smart' : `${title} | Findora`;
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
${siteUrl ? `<link rel="canonical" href="${esc(abs(url))}">\n<meta property="og:url" content="${esc(abs(url))}">` : ''}
<meta property="og:site_name" content="Findora">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(url === '/' ? full : title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(abs(image))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/assets/icon.png">
<link rel="apple-touch-icon" href="/assets/icon.png">
<link rel="preload" href="/assets/fonts/${font('archivoblack')}" as="font" crossorigin>
<link rel="stylesheet" href="/assets/styles.css?v=${version}">
<script src="/assets/app.js?v=${version}" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${hasDemo ? '<p class="demobar">Preview: items marked Demo are sample entries, not real offers.</p>' : ''}
<header class="top">
  <div class="wrap bar">
    ${logo}
    <nav id="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === url ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
    <button class="icon" id="searchBtn" aria-label="Search products" aria-expanded="false" aria-controls="searchPanel"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button>
    <button class="icon menu" id="menuBtn" aria-label="Menu" aria-expanded="false" aria-controls="nav"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg></button>
  </div>
  <form class="searchpanel wrap" id="searchPanel" action="/products/" role="search" hidden>
    <label class="sr" for="headSearch">Search products by name</label>
    <input id="headSearch" type="search" name="q" placeholder="Search products by name">
    <button class="btn">Search</button>
  </form>
</header>
<main id="main">${body}</main>
<footer class="foot">
  <div class="wrap">
    <div class="footgrid">
      <div>${logo}<p>Discover. Compare. Shop smart.</p></div>
      <ul><li><a href="/about/">About Findora</a></li><li><a href="/contact/">Contact</a></li><li><a href="${ig}" target="_blank" rel="noopener">Instagram @${esc(settings.instagram)}</a></li></ul>
      <ul><li><a href="/affiliate-disclosure/">Affiliate disclosure</a></li><li><a href="/privacy/">Privacy policy</a></li><li><a href="/terms/">Terms &amp; conditions</a></li></ul>
    </div>
    <p class="fine">${DISCLOSURE} ${PRICE_NOTE}</p>
    <p class="fine">&copy; ${new Date().getFullYear()} Findora</p>
  </div>
</footer>
</body>
</html>
`;
    const dest = path.join(OUT, file || path.join(url, 'index.html'));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, html);
    if (!noindex && !file) sitemap.push(url);
  }

  const priceBlock = p => p.price == null ? '<p class="price"><span class="noprice">See price on marketplace</span></p>'
    : `<p class="price"><strong>${money(p.price, p.currency)}</strong>${discount(p) ? ` <s><span class="sr">Original price </span>${money(p.originalPrice, p.currency)}</s> <em>${discount(p)}% off</em>` : ''}</p>`;

  const dealButton = (p, cls = '') => p.affiliateUrl
    ? `<a class="btn ${cls}" href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored nofollow noopener">View deal on ${esc(p.marketplace)}<span class="sr"> (opens in a new tab)</span></a>`
    : `<span class="btn off ${cls}">Demo: no link yet</span>`;

  const card = (p, h = 'h3') => `<article class="card" data-name="${esc(p.name.toLowerCase())}" data-category="${esc(p.category)}" data-market="${esc(p.marketplace)}" data-price="${p.price ?? ''}" data-currency="${esc(p.currency)}" data-date="${p.dateAdded}" data-featured="${p.featured ? 1 : 0}">
  <a class="shot" href="/product/${p.slug}/" tabindex="-1" aria-hidden="true"><img src="${variant(p.images[0], 'thumb')}" alt="" width="600" height="600" loading="lazy" decoding="async">${p.demo ? '<span class="demo">Demo</span>' : ''}</a>
  <p class="meta"><span>${esc(p.category)}</span><span>${esc(p.marketplace)}</span></p>
  <${h}><a href="/product/${p.slug}/">${esc(p.name)}</a></${h}>
  <p class="desc">${esc(p.shortDescription)}</p>
  ${priceBlock(p)}
  ${dealButton(p, 'small')}
</article>`;

  const grid = (list, h) => `<div class="grid">${list.map(p => card(p, h)).join('')}</div>`;
  const catImage = c => {
    const p = products.find(p => p.category === c.name);
    return p ? variant(p.images[0], 'thumb') : `/images/products/${c.demo}-thumb.jpg`;
  };
  const count = c => products.filter(p => p.category === c.name).length;
  const cats = h => `<ul class="cats">${CATEGORIES.map(c => `<li><a href="/category/${c.slug}/"><img src="${catImage(c)}" alt="" width="600" height="600" loading="lazy"><${h}>${esc(c.name)}</${h}><p>${count(c)} ${count(c) === 1 ? 'find' : 'finds'}</p></a></li>`).join('')}</ul>`;

  const section = (title, link, inner) => `<section class="wrap block"><div class="head"><h2>${title}</h2>${link ? `<a href="${link[0]}">${link[1]}</a>` : ''}</div>${inner}</section>`;
  const featured = products.filter(p => p.featured);

  page('/', {
    title: 'Findora', description: 'Explore useful finds, trending gadgets and everyday products, with direct links to the marketplaces that sell them.',
    body: `<section class="hero">
  <div class="herotext"><h1>Discover Products Worth Buying.</h1>
  <p>Explore useful finds, trending gadgets and everyday products — all in one place.</p>
  <a class="btn" href="/products/">Explore products</a></div>
  <img src="${esc(settings.heroImage)}" alt="${esc(settings.heroAlt)}" width="1600" height="1200" fetchpriority="high">
</section>
${section('Shop by category', ['/categories/', 'All categories'], cats('h3'))}
${featured.length ? section('Trending finds', ['/trending/', 'See all trending'], grid(featured.slice(0, 4))) : ''}
${products.length ? section('Latest finds', ['/products/', 'See all products'], grid(products.slice(0, 8))) : section('Latest finds', null, '<p>New finds are on the way.</p>')}
<section class="why"><div class="wrap"><h2>Why Findora?</h2><div class="whygrid">
  <div><h3>Useful product discoveries</h3><p>Practical gadgets, accessories and everyday items, gathered in one place.</p></div>
  <div><h3>Easy product comparison</h3><p>Features, specifications, price and marketplace are laid out the same way on every page.</p></div>
  <div><h3>Direct links to marketplaces</h3><p>You buy on the marketplace itself. We never take your payment.</p></div>
</div></div></section>`,
  });

  const options = a => a.map(v => `<option>${esc(v)}</option>`).join('');
  const markets = [...new Set(products.map(p => p.marketplace))].sort();
  page('/products/', {
    title: 'All products', description: 'Search and filter every Findora find by category, marketplace, date and price.',
    body: `<div class="wrap block"><h1>All products</h1>
<form class="filters" id="filters">
  <label class="wide">Search by name<input type="search" name="q"></label>
  <label>Category<select name="category"><option value="">All categories</option>${options(CATEGORIES.map(c => c.name))}</select></label>
  <label>Marketplace<select name="market"><option value="">All marketplaces</option>${options(markets)}</select></label>
  <label>Sort by<select name="sort"><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
  <label class="check"><input type="checkbox" name="featured" value="1"> Featured only</label>
</form>
<p class="status"><span id="count" role="status">${products.length} products</span> <span id="sortnote"></span></p>
${grid(products, 'h2')}
<div id="empty" class="empty" hidden><p>No products match these filters.</p><button class="btn" id="reset" type="button">Clear filters</button></div>
</div>`,
  });

  page('/categories/', { title: 'Categories', description: 'Browse Findora finds by category.', body: `<div class="wrap block"><h1>Categories</h1>${cats('h2')}</div>` });
  for (const c of CATEGORIES) {
    const list = products.filter(p => p.category === c.name);
    page(`/category/${c.slug}/`, {
      title: c.name, description: `${c.name} finds on Findora. ${c.blurb}`, noindex: !list.some(p => !p.demo),
      body: `<div class="wrap block"><h1>${esc(c.name)}</h1><p class="intro">${c.blurb}</p>${list.length ? grid(list, 'h2') : '<div class="empty"><p>No finds in this category yet.</p><a class="btn" href="/products/">Explore all products</a></div>'}</div>`,
    });
  }
  page('/trending/', {
    title: 'Trending finds', description: 'Products Findora is featuring right now.',
    body: `<div class="wrap block"><h1>Trending finds</h1><p class="intro">Products we are featuring right now.</p>${featured.length ? grid(featured, 'h2') : '<div class="empty"><p>Nothing is featured yet.</p><a class="btn" href="/products/">Explore all products</a></div>'}</div>`,
  });

  for (const p of products) {
    const related = products.filter(o => o.id !== p.id && o.category === p.category).slice(0, 4);
    const specs = Object.entries(p.specifications || {});
    const cat = CATEGORIES.find(c => c.name === p.category);
    page(`/product/${p.slug}/`, {
      title: p.name, description: p.shortDescription, type: 'article', noindex: !!p.demo, image: variant(p.images[0], 'og'),
      body: `<div class="wrap">
<p class="crumbs"><a href="/products/">All products</a> / <a href="/category/${cat.slug}/">${esc(p.category)}</a></p>
<div class="product">
  <div class="gallery">
    <div class="mainshot"><img id="mainimg" src="${p.images[0]}" alt="${esc(p.name)}" width="1200" height="1200">${p.demo ? '<span class="demo">Demo</span>' : ''}</div>
    ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((s, i) => `<button type="button" data-src="${s}" aria-label="Show image ${i + 1}" aria-pressed="${!i}"><img src="${variant(s, 'thumb')}" alt="" width="90" height="90" loading="lazy"></button>`).join('')}</div>` : ''}
  </div>
  <div class="buy">
    <h1>${esc(p.name)}</h1>
    <p class="lead">${esc(p.shortDescription)}</p>
    ${priceBlock(p)}
    ${p.priceCheckedOn && p.price != null ? `<p class="small">Price checked on ${date(p.priceCheckedOn)}.</p>` : ''}
    <dl class="facts"><dt>Marketplace</dt><dd>${esc(p.marketplace)}</dd><dt>Category</dt><dd>${esc(p.category)}</dd>${p.availability && p.availabilityCheckedOn ? `<dt>Availability</dt><dd>${esc(p.availability)} (checked ${date(p.availabilityCheckedOn)})</dd>` : ''}</dl>
    ${dealButton(p, 'full')}
    <p class="small">${p.affiliateUrl ? `Affiliate link: we may earn a commission, at no additional cost to you. You complete your purchase on ${esc(p.marketplace)}.` : 'This sample entry has no affiliate link.'} <a href="/affiliate-disclosure/">Disclosure</a></p>
  </div>
</div>
<div class="details">
  ${p.description ? `<section><h2>About this product</h2>${p.description.split(/\n\s*\n/).map(t => `<p>${esc(t)}</p>`).join('')}</section>` : ''}
  ${p.features?.length ? `<section><h2>Main features</h2><ul>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>` : ''}
  ${specs.length ? `<section><h2>Specifications</h2><table>${specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table></section>` : ''}
  <section><h2>Before you buy</h2>${p.buyingNotes ? `<p>${esc(p.buyingNotes)}</p>` : ''}<p>${PRICE_NOTE}</p></section>
</div>
</div>
${related.length ? section('More in ' + esc(p.category), null, grid(related)) : ''}`,
    });
  }

  const contact = `${settings.contactEmail ? `<p>Email: <a href="mailto:${esc(settings.contactEmail)}">${esc(settings.contactEmail)}</a></p>` : ''}<p>Instagram: <a href="${ig}" target="_blank" rel="noopener">@${esc(settings.instagram)}</a></p>`;
  const doc = (url, title, description, html) => page(url, { title, description, body: `<div class="wrap block prose"><h1>${title}</h1>${html}</div>` });
  doc('/about/', 'About Findora', 'What Findora is and how it works.', `<p>Findora is a product discovery site. We collect useful products, gadgets, accessories and everyday items, and link to the marketplaces that sell them.</p><p>Findora is not a shop. We do not sell, ship or take payment for anything. Your order, delivery, returns and warranty are handled by the marketplace and its seller.</p><h2>How we earn</h2><p>${DISCLOSURE}</p>`);
  doc('/contact/', 'Contact', 'How to reach Findora.', `<p>Questions, corrections or a broken link? Send us a message.</p>${contact}<p>For problems with an order or a refund, contact the marketplace you bought from. We cannot see or change your order.</p>`);
  doc('/affiliate-disclosure/', 'Affiliate disclosure', 'How affiliate links work on Findora.', `<p>${DISCLOSURE}</p><p>When you choose "View deal", you leave Findora and open the marketplace in a new tab. Whether a purchase is recorded for a commission depends on the rules of that affiliate program.</p><h2>Prices and availability</h2><p>${PRICE_NOTE}</p>`);
  doc('/privacy/', 'Privacy policy', 'How Findora handles your information.', `<p>Findora has no accounts, checkout or contact forms, and this website does not set its own cookies or run analytics or advertising scripts.</p><h2>Server logs</h2><p>The company that hosts this website may record technical information such as IP address, browser type and pages requested, to deliver and protect the service.</p><h2>Links to other sites</h2><p>Affiliate links open marketplaces and affiliate networks that may use cookies or similar technology under their own privacy policies.</p><h2>Messages you send us</h2><p>If you contact us, we use what you send only to reply to you.</p><h2>Contact</h2>${contact}`);
  doc('/terms/', 'Terms &amp; conditions', 'The terms for using Findora.', `<p>By using Findora you agree to these terms.</p><h2>Information only</h2><p>Findora provides product information to help you shop. We try to keep it accurate but cannot guarantee that it is complete or current.</p><h2>Purchases</h2><p>Purchases are made with third-party marketplaces and sellers under their terms. Findora is not a party to the sale and is not responsible for products, delivery, returns, refunds or warranties.</p><h2>Prices</h2><p>${PRICE_NOTE}</p><h2>Names and trademarks</h2><p>Marketplace and brand names belong to their owners.</p><h2>Changes</h2><p>We may update the site and these terms at any time.</p>`);

  page('/404.html', { title: 'Page not found', description: 'This page does not exist.', noindex: true, file: '404.html', body: '<div class="wrap block prose"><h1>Page not found</h1><p>This find may have been removed or the address is mistyped.</p><a class="btn" href="/products/">Explore products</a></div>' });

  if (siteUrl) fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(u => `<url><loc>${esc(abs(u))}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
  return { count: products.length, demo: products.filter(p => p.demo).length, warnings };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = build();
  console.log(`Built ${r.count} products (${r.demo} demo) into the "site" folder.`);
  r.warnings.forEach(w => console.log('Note: ' + w));
}
