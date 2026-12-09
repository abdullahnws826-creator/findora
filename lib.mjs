// Shared rules used by both the site builder and the product manager.
export const CATEGORIES = [
  { name: 'Electronics & Gadgets', slug: 'electronics-gadgets', demo: 'demo-earbuds', blurb: 'Audio, charging and small tech.' },
  { name: 'Home & Kitchen', slug: 'home-kitchen', demo: 'demo-kettle', blurb: 'Cooking, storage and lighting.' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care', demo: 'demo-serum', blurb: 'Grooming and daily care.' },
  { name: 'Fashion & Accessories', slug: 'fashion-accessories', demo: 'demo-bag', blurb: 'Bags and things you wear.' },
  { name: 'Tools & DIY', slug: 'tools-diy', demo: 'demo-tools', blurb: 'Repairs and weekend jobs.' },
  { name: 'Everyday Essentials', slug: 'everyday-essentials', demo: 'demo-bottle', blurb: 'The things you reach for daily.' },
];
export const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const isWebUrl = u => { try { return /^https?:$/.test(new URL(u).protocol) && !/\s/.test(u); } catch { return false; } };

export function problems(p, all = []) {
  const e = [];
  if (!p.name?.trim()) e.push('Add a product name.');
  if (!p.slug || p.slug !== slugify(p.slug)) e.push('The page address may use only small letters, numbers and hyphens.');
  if (all.some(o => o.id !== p.id && o.slug === p.slug)) e.push('Another product already uses this page address.');
  if (!CATEGORIES.some(c => c.name === p.category)) e.push('Choose a category.');
  if (p.affiliateUrl && !isWebUrl(p.affiliateUrl)) e.push('The affiliate link must be a full address starting with https:// and contain no spaces.');
  for (const k of ['price', 'originalPrice']) if (p[k] != null && !(Number.isFinite(p[k]) && p[k] > 0)) e.push('Prices must be numbers above zero, or empty.');
  if (p.price != null && !p.currency) e.push('Choose a currency for the price.');
  if (p.status === 'published') {
    if (!p.shortDescription?.trim()) e.push('Add a short description before publishing.');
    if (!p.marketplace?.trim()) e.push('Add the marketplace name before publishing.');
    if (!p.images?.length) e.push('Add at least one image before publishing.');
    if (!p.demo && !p.affiliateUrl) e.push('Add your affiliate link before publishing.');
  }
  return e;
}
