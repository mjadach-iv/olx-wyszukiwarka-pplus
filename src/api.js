const BASE = 'https://www.olx.pl/api/v1/offers/';

export function buildApiUrl({ keywords, min, max, offset = 0, limit = 50 }) {
  const params = new URLSearchParams();
  params.set('offset', String(offset));
  params.set('limit', String(limit));
  params.set('query', keywords);
  params.set('filter_float_price:from', String(min));
  params.set('filter_float_price:to', String(max));
  return `${BASE}?${params.toString()}`;
}

const MONTHS_GEN = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];

function formatDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `Dzisiaj o ${hh}:${mm}`;
  }
  const day = String(d.getDate()).padStart(2, '0');
  return `${day} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

function pickImageUrl(photos) {
  const p = photos?.[0];
  if (!p?.link) return null;
  // The link has `{width}x{height}` placeholders.
  return p.link.replace('{width}', '360').replace('{height}', '270');
}

function pickCity(location) {
  const city = location?.city?.name;
  const district = location?.district?.name;
  if (!city) return null;
  return district ? `${city}, ${district}` : city;
}

function pickMeta(params) {
  if (!Array.isArray(params)) return '';
  return params
    .filter((p) => p?.key && p.key !== 'price')
    .map((p) => {
      const name = p?.name ?? '';
      const v = p?.value;
      const label =
        typeof v === 'string' ? v : v?.label ?? v?.name ?? v?.key ?? '';
      return [name, label].filter(Boolean).join(': ');
    })
    .filter(Boolean)
    .join(' | ');
}

export function mapOffer(ad) {
  const priceParam = ad.params?.find((p) => p.key === 'price');
  const pv = priceParam?.value;
  const price = pv?.value ?? null;
  const negocjacja = !!(pv?.negotiable || pv?.arranged);
  return {
    id: String(ad.id),
    title: ad.title,
    url: ad.url,
    price,
    negocjacja,
    imageUrl: pickImageUrl(ad.photos),
    city: pickCity(ad.location),
    dateAdded: formatDate(ad.created_time),
    description: (ad.description ?? '').replace(/<br\s*\/?>/gi, '').trim(),
    meta: pickMeta(ad.params),
  };
}
