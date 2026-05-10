import { fetchPage } from './fetch.js';
import { buildApiUrl, mapOffer } from './api.js';

const PAGE_SIZE = 50;
// OLX caps a single price-range query at 1000 results. When we hit that cap,
// recursively split the range in half and merge — so a 1000-item hit on
// [1000, 2000] becomes [1000, 1500] + [1500, 2000], and so on.
const SPLIT_THRESHOLD = 1000;

function dedupeById(offers) {
  const seen = new Map();
  for (const o of offers) {
    if (!o.id) continue;
    if (!seen.has(o.id)) seen.set(o.id, o);
  }
  return [...seen.values()];
}

async function fetchOffersPage({ keywords, min, max, offset }) {
  const url = buildApiUrl({ keywords, min, max, offset, limit: PAGE_SIZE });
  const text = await fetchPage(url);
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error(`API returned non-JSON for ${url}: ${e.message}`);
  }
  const data = Array.isArray(json.data) ? json.data : [];
  const total = json.metadata?.total_elements ?? data.length;
  return { offers: data.map(mapOffer), total };
}

async function paginateRange({ keywords, min, max, firstPage }) {
  const tag = `[${min}-${max}]`;
  const all = [...firstPage.offers];
  console.error(`${tag} offset 0 (+${firstPage.offers.length}) / ${firstPage.total}`);
  let offset = firstPage.offers.length;
  while (offset < firstPage.total) {
    const next = await fetchOffersPage({ keywords, min, max, offset });
    all.push(...next.offers);
    console.error(`${tag} offset ${offset} (+${next.offers.length}) / ${firstPage.total}`);
    if (next.offers.length === 0) break;
    offset += next.offers.length;
  }
  return all;
}

async function scrapeRange({ keywords, min, max }) {
  const firstPage = await fetchOffersPage({ keywords, min, max, offset: 0 });
  const mid = Math.floor((min + max) / 2);
  const canSplit = mid > min && mid < max;

  if (firstPage.total >= SPLIT_THRESHOLD && canSplit) {
    console.error(
      `[${min}-${max}] capped at ${firstPage.total}, splitting into [${min}-${mid}] + [${mid}-${max}]`,
    );
    const left = await scrapeRange({ keywords, min, max: mid });
    const right = await scrapeRange({ keywords, min: mid, max });
    return [...left, ...right];
  }

  return paginateRange({ keywords, min, max, firstPage });
}

export async function scrapeAll({ keywords, min, max }) {
  const all = await scrapeRange({ keywords, min, max });
  return dedupeById(all);
}
