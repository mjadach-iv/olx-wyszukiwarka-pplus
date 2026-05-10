import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

const BASE = 'https://www.olx.pl/oferty';

export function buildUrl({ keywords, min, max, page = 1 }) {
  const slug = encodeURIComponent(keywords).replace(/%20/g, '-');
  // Match OLX's own URL shape: brackets percent-encoded, colon left literal.
  const parts = [
    `search%5Bfilter_float_price:from%5D=${encodeURIComponent(min)}`,
    `search%5Bfilter_float_price:to%5D=${encodeURIComponent(max)}`,
  ];
  if (page > 1) parts.push(`page=${page}`);
  return `${BASE}/q-${slug}/?${parts.join('&')}`;
}

export function parseArgs(argv = hideBin(process.argv)) {
  return yargs(argv)
    .option('keywords', {
      type: 'string',
      demandOption: true,
      describe: 'Search query, e.g. "macbook"',
    })
    .option('min', {
      type: 'number',
      demandOption: true,
      describe: 'Minimum price in PLN',
    })
    .option('max', {
      type: 'number',
      demandOption: true,
      describe: 'Maximum price in PLN',
    })
    .option('exclude', {
      type: 'array',
      default: [],
      describe: 'Title substrings to drop (case-insensitive, OR)',
    })
    .option('exclude-all', {
      type: 'array',
      default: [],
      describe:
        'Drop only if ALL terms in a comma-separated group match. Repeat for multiple groups. Example: --exclude-all air,13 pro,14',
    })
    .option('exclude-strict', {
      type: 'array',
      default: [],
      describe:
        'Drop on a term unless any "::"-separated exception regex matches the title. Example: --exclude-strict "16::16 GB::16/\\w+" drops "iPhone 16" but keeps "RAM 16 GB" and "16/2028".',
    })
    .option('description', {
      type: 'array',
      default: [],
      describe:
        'After title filtering, drop offers whose DESCRIPTION contains any of these terms (case-insensitive, OR, whole-token).',
    })
    .option('out', {
      type: 'string',
      default: 'results.json',
      describe: 'Output JSON path',
    })
    .strict()
    .parseSync();
}
