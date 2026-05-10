#!/usr/bin/env node
import fs from 'node:fs';
import { parseArgs } from './cli.js';
import { scrapeAll } from './scrape.js';
import { filterOffers } from './filter.js';
import { renderHtml } from './render.js';

function htmlPathFor(jsonOut) {
  return jsonOut.endsWith('.json')
    ? jsonOut.replace(/\.json$/, '.html')
    : `${jsonOut}.html`;
}

async function main() {
  const args = parseArgs();
  const offers = await scrapeAll(args);
  const { kept, dropped } = filterOffers(
    offers,
    args.exclude,
    args.excludeAll,
    args.keywords,
    args.excludeStrict,
  );
  const titleMisses = dropped.filter((o) =>
    String(o.droppedBecause).startsWith('title-missing:'),
  ).length;
  console.error(
    `Found ${offers.length}, kept ${kept.length}, dropped ${dropped.length} (${titleMisses} title-mismatch)`,
  );
  const byPrice = (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity);
  kept.sort(byPrice);
  dropped.sort(byPrice);
  fs.writeFileSync(
    args.out,
    JSON.stringify({ included: kept, excluded: dropped }, null, 2),
  );
  console.error(`Wrote ${args.out}`);

  const htmlPath = htmlPathFor(args.out);
  fs.writeFileSync(
    htmlPath,
    renderHtml(kept, {
      keywords: args.keywords,
      min: args.min,
      max: args.max,
      exclude: args.exclude,
      excludeAll: args.excludeAll,
      excludeStrict: args.excludeStrict,
      excluded: dropped,
    }),
  );
  console.error(`Wrote ${htmlPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
