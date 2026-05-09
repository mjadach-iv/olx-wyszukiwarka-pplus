import { fetchPage } from './fetch.js';
import { buildApiUrl, mapOffer } from './api.js';

const PAGE_SIZE = 50;

function dedupeById(offers) {
  const seen = new Map();
  for (const o of offers) {
    if (!o.id) continue;
    if (!seen.has(o.id)) seen.set(o.id, o);
  }
  return [...seen.values()];
}

export async function scrapeAll({ keywords, min, max }) {
  const all = [];
  let offset = 0;
  let total = null;

  while (true) {
    const url = buildApiUrl({ keywords, min, max, offset, limit: PAGE_SIZE });
    const text = await fetchPage(url);
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      throw new Error(`API returned non-JSON for ${url}: ${e.message}`);
    }

    const data = Array.isArray(json.data) ? json.data : [];
    const offers = data.map(mapOffer);
    all.push(...offers);

    total = json.metadata?.total_elements ?? all.length;
    console.error(`offset ${offset} (+${offers.length}) / ${total}`);

    if (offers.length === 0) break;
    offset += offers.length;
    if (offset >= total) break;
  }

  return dedupeById(all);
}
