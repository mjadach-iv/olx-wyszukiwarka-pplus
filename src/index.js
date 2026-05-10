#!/usr/bin/env node
import fs from 'node:fs';
import { parseArgs } from './cli.js';
import { scrapeAll } from './scrape.js';
import { filterOffers, filterByDescription } from './filter.js';
import { renderHtml } from './render.js';

function htmlPathFor(jsonOut) {
  return jsonOut.endsWith('.json')
    ? jsonOut.replace(/\.json$/, '.html')
    : `${jsonOut}.html`;
}

async function main() {
  const args = parseArgs();
  const offers = await scrapeAll(args);
  const { kept: titleKept, dropped } = filterOffers(
    offers,
    args.exclude,
    args.excludeAll,
    args.keywords,
    args.excludeStrict,
  );
  const descriptionPhase = process.argv.some(
    (a) => a === '--description' || a.startsWith('--description='),
  );
  const { kept, dropped: descDropped } = descriptionPhase
    ? filterByDescription(titleKept, {
        exclude: args.exclude,
        excludeAll: args.excludeAll,
        excludeStrict: args.excludeStrict,
        description: args.description,
      })
    : { kept: titleKept, dropped: [] };
  const titleMisses = dropped.filter((o) =>
    String(o.droppedBecause).startsWith('title-missing:'),
  ).length;
  console.error(
    `Found ${offers.length}, kept ${kept.length}, dropped ${
      dropped.length + descDropped.length
    } (${titleMisses} title-mismatch, ${descDropped.length} description)`,
  );
  const byPrice = (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity);
  kept.sort(byPrice);
  descDropped.sort(byPrice);
  dropped.sort(byPrice);
  fs.writeFileSync(
    args.out,
    JSON.stringify(
      {
        included: kept,
        excludedByDescription: descDropped,
        excluded: dropped,
      },
      null,
      2,
    ),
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
      description: args.description,
      excludedByDescription: descDropped,
      excluded: dropped,
    }),
  );
  console.error(`Wrote ${htmlPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
