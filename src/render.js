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

function renderCard(o) {
  const img = o.imageUrl
    ? `<img src="${escapeHtml(o.imageUrl)}" alt="" loading="lazy" />`
    : `<div class="no-img">brak zdjęcia</div>`;
  const negoc = o.negocjacja
    ? `<div class="nego">do negocjacji</div>`
    : '';
  const locDate = [o.city, o.dateAdded].filter(Boolean).map(escapeHtml).join(' - ');
  return `
  <a class="card" href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">
    <div class="thumb">${img}</div>
    <div class="body">
      <h3 class="title">${escapeHtml(o.title)}</h3>
      <div class="meta">${locDate}</div>
    </div>
    <div class="price-col">
      <div class="price">${escapeHtml(formatPrice(o.price))}</div>
      ${negoc}
    </div>
  </a>`;
}

export function renderHtml(offers, { keywords, min, max } = {}) {
  const heading = [
    keywords ? `q=${keywords}` : '',
    min != null ? `min=${min}` : '',
    max != null ? `max=${max}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const cards = offers.map(renderCard).join('\n');

  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<title>OLX results${heading ? ' — ' + escapeHtml(heading) : ''}</title>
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
  header .sub { color: var(--muted); font-size: 13px; margin-top: 4px; }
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
  @media (max-width: 640px) {
    .card { grid-template-columns: 100px 1fr; grid-template-rows: auto auto; }
    .price-col { grid-column: 2; align-items: flex-start; text-align: left; margin-top: 6px; }
  }
</style>
</head>
<body>
<header>
  <h1>OLX results — ${offers.length} items</h1>
  ${heading ? `<div class="sub">${escapeHtml(heading)}</div>` : ''}
</header>
<main>
${cards}
</main>
</body>
</html>
`;
}
