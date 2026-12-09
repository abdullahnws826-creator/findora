const $ = s => document.querySelector(s);

function toggle(btn, target, open) {
  btn.setAttribute('aria-expanded', open);
  if (target.id === 'nav') target.classList.toggle('open', open); else target.hidden = !open;
}
const menuBtn = $('#menuBtn'), nav = $('#nav'), searchBtn = $('#searchBtn'), panel = $('#searchPanel');
const isOpen = b => b.getAttribute('aria-expanded') === 'true';
menuBtn.onclick = () => { toggle(searchBtn, panel, false); toggle(menuBtn, nav, !isOpen(menuBtn)); };
searchBtn.onclick = () => {
  toggle(menuBtn, nav, false);
  toggle(searchBtn, panel, !isOpen(searchBtn));
  if (isOpen(searchBtn)) $('#headSearch').focus();
};
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  for (const [b, t] of [[menuBtn, nav], [searchBtn, panel]]) if (isOpen(b)) { toggle(b, t, false); b.focus(); }
});

document.querySelectorAll('.thumbs button').forEach(b => b.onclick = () => {
  $('#mainimg').src = b.dataset.src;
  document.querySelectorAll('.thumbs button').forEach(o => o.setAttribute('aria-pressed', o === b));
});

const form = $('#filters');
if (form) {
  const grid = $('.grid'), cards = [...grid.children], f = form.elements;
  const params = new URLSearchParams(location.search);
  for (const k of ['q', 'category', 'market', 'sort']) if (params.has(k)) f[k].value = params.get(k);
  if (!f.sort.value) f.sort.value = 'new';
  f.featured.checked = params.get('featured') === '1';

  function apply() {
    const words = f.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const shown = cards.filter(c => {
      const d = c.dataset;
      const ok = words.every(w => d.name.includes(w))
        && (!f.category.value || d.category === f.category.value)
        && (!f.market.value || d.market === f.market.value)
        && (!f.featured.checked || d.featured === '1');
      c.hidden = !ok;
      return ok;
    });
    // Prices are only comparable when every priced result uses one currency.
    const mixed = new Set(shown.filter(c => c.dataset.price).map(c => c.dataset.currency)).size > 1;
    for (const o of f.sort.options) if (o.value !== 'new') o.disabled = mixed;
    if (mixed && f.sort.value !== 'new') f.sort.value = 'new';
    $('#sortnote').textContent = mixed ? 'To sort by price, pick a marketplace that lists in one currency.' : '';
    const dir = f.sort.value === 'high' ? -1 : 1;
    [...cards].sort((a, b) => {
      if (f.sort.value !== 'new') {
        const x = a.dataset.price, y = b.dataset.price;
        if (!x || !y) return !x - !y;
        return (x - y) * dir;
      }
      return b.dataset.date.localeCompare(a.dataset.date);
    }).forEach(c => grid.append(c));
    $('#count').textContent = `${shown.length} ${shown.length === 1 ? 'product' : 'products'}`;
    $('#empty').hidden = shown.length > 0;
    const next = new URLSearchParams([...new FormData(form)].filter(([k, v]) => v && !(k === 'sort' && v === 'new')));
    history.replaceState(null, '', next.size ? '?' + next : location.pathname);
  }
  form.addEventListener('input', apply);
  form.onsubmit = e => e.preventDefault();
  $('#reset').onclick = () => { form.reset(); for (const k of ['q', 'category', 'market']) f[k].value = ''; f.sort.value = 'new'; f.featured.checked = false; apply(); };
  apply();
}
