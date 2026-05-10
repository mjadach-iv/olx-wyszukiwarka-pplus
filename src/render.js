function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPrice(price) {
  if (price == null) return '—';
  // Polish format: "3 600 zł"
  const intPart = Math.round(price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${intPart} zł`;
}

function renderCard(o, { excluded = false } = {}) {
  const img = o.imageUrl
    ? `<img src="${escapeHtml(o.imageUrl)}" alt="" loading="lazy" />`
    : `<div class="no-img">brak zdjęcia</div>`;
  const negoc = o.negocjacja
    ? `<div class="nego">do negocjacji</div>`
    : '';
  const locDate = [o.city, o.dateAdded].filter(Boolean).map(escapeHtml).join(' - ');
  const reason =
    excluded && o.droppedBecause
      ? `<div class="drop"><code>${escapeHtml(String(o.droppedBecause))}</code></div>`
      : '';
  const descBtn =
    o.description || o.meta
      ? `<span class="desc-btn" role="button" tabindex="0" data-title="${escapeHtml(o.title)}" data-desc="${escapeHtml(o.description || '')}" data-meta="${escapeHtml(o.meta || '')}">pokaż opis</span>`
      : '';
  return `
  <a class="card${excluded ? ' card-excluded' : ''}" href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">
    <div class="thumb">${img}</div>
    <div class="body">
      <h3 class="title">${escapeHtml(o.title)}</h3>
      ${descBtn}
      <div class="meta">${locDate}</div>
      ${reason}
    </div>
    <div class="price-col">
      <div class="price">${escapeHtml(formatPrice(o.price))}</div>
      ${negoc}
    </div>
  </a>`;
}

export function renderHtml(
  offers,
  {
    keywords,
    min,
    max,
    exclude,
    excludeAll,
    excludeStrict,
    description,
    excludedByDescription = [],
    excluded = [],
  } = {},
) {
  const paramGroup = (label, values) => {
    const arr = Array.isArray(values) ? values : values != null ? [values] : [];
    if (arr.length === 0) return '';
    const chips = arr
      .map((t) => `<code>${escapeHtml(String(t))}</code>`)
      .join(' ');
    return `<span class="param"><span class="param-label">--${label}</span>${chips}</span>`;
  };

  const paramsLine = [
    paramGroup('keywords', keywords),
    paramGroup('min', min),
    paramGroup('max', max),
    paramGroup('exclude', exclude),
    paramGroup('exclude-all', excludeAll),
    paramGroup('exclude-strict', excludeStrict),
    paramGroup('description', description),
  ]
    .filter(Boolean)
    .join('');

  const totalExcluded = excludedByDescription.length + excluded.length;
  const cards = offers.map((o) => renderCard(o)).join('\n');
  const descCards = excludedByDescription
    .map((o) => renderCard(o, { excluded: true }))
    .join('\n');
  const excludedCards = excluded
    .map((o) => renderCard(o, { excluded: true }))
    .join('\n');

  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<title>OLX results${keywords ? ' — ' + escapeHtml(String(keywords)) : ''}</title>
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  :root {
    --bg: #f2f4f5;
    --card: #ffffff;
    --border: #e6e6e6;
    --text: #002f34;
    --muted: #6a7378;
    --price: #002f34;
    --link: #002f34;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: 14px;
  }
  header {
    padding: 16px 20px;
    background: #fff;
    border-bottom: 1px solid var(--border);
    position: sticky;
    top: 0;
    z-index: 10;
  }
  header h1 { margin: 0; font-size: 18px; font-weight: 600; }
  header .params {
    margin-top: 6px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    font-size: 12px;
    color: var(--muted);
  }
  header .param { display: inline; }
  header .param-label {
    font-weight: 600;
    color: var(--text);
    margin-right: 4px;
    white-space: nowrap;
  }
  header .param code {
    display: inline-block;
    background: #eef1f2;
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 1px 6px;
    margin: 0 4px 2px 0;
    font-size: 12px;
    color: var(--text);
    white-space: nowrap;
  }
  main {
    max-width: 760px;
    margin: 0 auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card {
    display: grid;
    grid-template-columns: 168px 1fr 200px;
    gap: 16px;
    align-items: stretch;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px;
    text-decoration: none;
    color: inherit;
    transition: box-shadow 0.15s ease, border-color 0.15s ease;
  }
  .card:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    border-color: #cfd5d8;
  }
  .thumb {
    width: 168px;
    height: 120px;
    background: #f5f5f5;
    border-radius: 6px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .no-img {
    color: var(--muted);
    font-size: 12px;
  }
  .body {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-width: 0;
  }
  .title {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
    line-height: 1.35;
    color: var(--link);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .meta {
    color: var(--muted);
    font-size: 12px;
    margin-top: 8px;
  }
  .price-col {
    text-align: right;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }
  .price {
    font-size: 18px;
    font-weight: 700;
    color: var(--price);
  }
  .nego {
    color: var(--muted);
    font-size: 12px;
    margin-top: 4px;
  }
  .drop { margin-top: 6px; }
  .drop code {
    background: #fdecea;
    border: 1px solid #f5c2bd;
    border-radius: 4px;
    padding: 1px 6px;
    font-size: 12px;
    color: #8a1f1a;
  }
  .desc-btn {
    display: inline-block;
    align-self: flex-start;
    margin-top: 6px;
    padding: 2px 8px;
    font-size: 12px;
    color: var(--muted);
    background: #f5f7f8;
    border: 1px solid var(--border);
    border-radius: 4px;
    cursor: pointer;
    user-select: none;
  }
  .desc-btn:hover { background: #e6ebed; color: var(--text); }
  .desc-btn:focus { outline: 2px solid #b3d4fc; outline-offset: 1px; }
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 100;
    padding: 16px;
  }
  .modal-backdrop[data-open="1"] { display: flex; }
  .modal {
    background: #fff;
    border-radius: 8px;
    max-width: 640px;
    width: 100%;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
  }
  .modal-head {
    padding: 14px 16px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  .modal-title { font-size: 16px; font-weight: 600; margin: 0; flex: 1; line-height: 1.35; }
  .modal-close {
    background: none;
    border: 0;
    font-size: 22px;
    line-height: 1;
    cursor: pointer;
    color: var(--muted);
    padding: 0 4px;
  }
  .modal-close:hover { color: var(--text); }
  .modal-meta {
    padding: 12px 16px 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .modal-meta:empty { display: none; }
  .meta-chip {
    display: inline-block;
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 12px;
    background: #fff;
    color: var(--text);
    white-space: nowrap;
  }
  .modal-body {
    padding: 14px 16px;
    overflow: auto;
    white-space: pre-wrap;
    font-size: 14px;
    line-height: 1.5;
  }
  .card-excluded { opacity: 0.65; background: #fafafa; }
  .card-excluded:hover { opacity: 1; }
  .section-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
    margin: 16px 0 4px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  details.section { margin: 16px 0 0; }
  details.section > summary {
    cursor: pointer;
    list-style: none;
    user-select: none;
    margin: 0 0 4px;
    padding: 6px 8px;
    border-radius: 6px;
    background: #eef1f2;
    border: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  details.section > summary::-webkit-details-marker { display: none; }
  details.section > summary::before {
    content: "▶";
    font-size: 10px;
    color: var(--muted);
    transition: transform 0.15s ease;
  }
  details.section[open] > summary::before { transform: rotate(90deg); }
  details.section > .section-cards {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
  }
  @media (max-width: 640px) {
    .card { grid-template-columns: 100px 1fr; grid-template-rows: auto auto; }
    .price-col { grid-column: 2; align-items: flex-start; text-align: left; margin-top: 6px; }
  }
</style>
</head>
<body>
<header>
  <h1>OLX results — ${offers.length} items, ${totalExcluded} excluded</h1>
  ${paramsLine ? `<div class="params">${paramsLine}</div>` : ''}
</header>
<main>
  <div class="section-title">Included — ${offers.length} items</div>
${cards}
${
  excludedByDescription.length
    ? `  <details class="section"><summary class="section-title">Excluded based on description / metadata — ${excludedByDescription.length} of ${totalExcluded} excluded</summary><div class="section-cards">\n${descCards}\n  </div></details>\n`
    : ''
}${
  excluded.length
    ? `  <details class="section"><summary class="section-title">Excluded — ${excluded.length} of ${totalExcluded} excluded</summary><div class="section-cards">\n${excludedCards}\n  </div></details>`
    : ''
}
</main>
<div class="modal-backdrop" id="desc-modal" aria-hidden="true">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="desc-modal-title">
    <div class="modal-head">
      <h2 class="modal-title" id="desc-modal-title"></h2>
      <button class="modal-close" type="button" aria-label="Zamknij">&times;</button>
    </div>
    <div class="modal-meta" id="desc-modal-meta"></div>
    <div class="modal-body" id="desc-modal-body"></div>
  </div>
</div>
<script>
(function () {
  var modal = document.getElementById('desc-modal');
  var titleEl = document.getElementById('desc-modal-title');
  var metaEl = document.getElementById('desc-modal-meta');
  var bodyEl = document.getElementById('desc-modal-body');
  function open(title, desc, meta) {
    titleEl.textContent = title || '';
    metaEl.textContent = '';
    if (meta) {
      var parts = meta.split(' | ');
      for (var i = 0; i < parts.length; i++) {
        var label = parts[i];
        if (!label) continue;
        var chip = document.createElement('span');
        chip.className = 'meta-chip';
        chip.textContent = label;
        metaEl.appendChild(chip);
      }
    }
    bodyEl.textContent = desc || '';
    modal.setAttribute('data-open', '1');
    modal.setAttribute('aria-hidden', 'false');
  }
  function close() {
    modal.removeAttribute('data-open');
    modal.setAttribute('aria-hidden', 'true');
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.desc-btn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      open(
        btn.getAttribute('data-title'),
        btn.getAttribute('data-desc'),
        btn.getAttribute('data-meta'),
      );
      return;
    }
    if (e.target === modal || (e.target.classList && e.target.classList.contains('modal-close'))) {
      close();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      var t = e.target;
      if (t && t.classList && t.classList.contains('desc-btn')) {
        e.preventDefault();
        open(
          t.getAttribute('data-title'),
          t.getAttribute('data-desc'),
          t.getAttribute('data-meta'),
        );
      }
    } else if (e.key === 'Escape') {
      close();
    }
  });
})();
</script>
</body>
</html>
`;
}
