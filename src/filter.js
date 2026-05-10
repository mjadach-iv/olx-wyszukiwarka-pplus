function normalizeTerms(arr) {
  return (arr || []).map((t) => String(t).toLowerCase()).filter(Boolean);
}

function parseGroups(arr) {
  return (arr || [])
    .map((g) =>
      String(g)
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    )
    .filter((g) => g.length > 0);
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Class-aware boundary: a digit-edge only blocks adjacent digits (so `8` hits
// "8gb" and "iPhone 8" but not "128" or "5800"); a letter-edge blocks any
// alphanumeric (so `air` hits "RAM air" but not "airpods" or "fairground").
function makeMatcher(term) {
  const isDigit = (c) => /[0-9]/.test(c);
  const lead = isDigit(term[0]) ? '0-9' : 'a-z0-9';
  const trail = isDigit(term[term.length - 1]) ? '0-9' : 'a-z0-9';
  const re = new RegExp(
    `(^|[^${lead}])${escapeRegExp(term)}(?=$|[^${trail}])`,
    'i',
  );
  return (title) => re.test(title);
}

// Strict exclude entries are written as `term::except-regex::except-regex...`.
// The term is matched with the same whole-token rule as `--exclude`, but the
// offer is only dropped when NONE of the exception regexes match the title.
// So `16::16 GB::16/\w+` drops "iPhone 16" but keeps "RAM 16 GB" and "16/2028".
function parseStrictEntries(arr) {
  return (arr || [])
    .map((raw) => {
      const parts = String(raw).split('::');
      const term = (parts.shift() || '').trim().toLowerCase();
      if (!term) return null;
      const exceptions = parts
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => new RegExp(p, 'i'));
      return { term, match: makeMatcher(term), exceptions };
    })
    .filter(Boolean);
}

export function filterByDescription(
  offers,
  { exclude = [], excludeAll = [], excludeStrict = [], description = [] } = {},
) {
  const orTerms = [
    ...normalizeTerms(exclude),
    ...normalizeTerms(description),
  ].map((t) => ({ term: t, match: makeMatcher(t) }));
  const groups = parseGroups(excludeAll).map((g) => ({
    label: g.join('+'),
    matchers: g.map(makeMatcher),
  }));
  const strict = parseStrictEntries(excludeStrict);

  if (orTerms.length === 0 && groups.length === 0 && strict.length === 0) {
    return { kept: offers, dropped: [] };
  }

  const checkText = (text, prefix) => {
    const orHit = orTerms.find(({ match }) => match(text));
    if (orHit) return `${prefix}:${orHit.term}`;
    const groupHit = groups.find(({ matchers }) =>
      matchers.every((m) => m(text)),
    );
    if (groupHit) return `${prefix}:${groupHit.label}`;
    const strictHit = strict.find(
      ({ match, exceptions }) =>
        match(text) && !exceptions.some((re) => re.test(text)),
    );
    if (strictHit) return `${prefix}:strict:${strictHit.term}`;
    return null;
  };

  const kept = [];
  const dropped = [];
  for (const o of offers) {
    const desc = (o.description || '').toLowerCase();
    const meta = (o.meta || '').toLowerCase();
    const reason =
      checkText(desc, 'description') ?? checkText(meta, 'meta');
    if (reason) {
      dropped.push({ ...o, droppedBecause: reason });
    } else {
      kept.push(o);
    }
  }
  return { kept, dropped };
}

export function filterOffers(
  offers,
  excludeTerms = [],
  excludeAllGroups = [],
  keywords = '',
  excludeStrict = [],
) {
  const terms = normalizeTerms(excludeTerms).map((t) => ({
    term: t,
    match: makeMatcher(t),
  }));
  const groups = parseGroups(excludeAllGroups).map((g) => ({
    label: g.join('+'),
    matchers: g.map(makeMatcher),
  }));
  const strict = parseStrictEntries(excludeStrict);
  const required = String(keywords || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const kept = [];
  const dropped = [];
  for (const o of offers) {
    const title = (o.title || '').toLowerCase();

    if (required.length && !required.every((t) => title.includes(t))) {
      dropped.push({
        ...o,
        droppedBecause: `title-missing:${required.join(' ')}`,
      });
      continue;
    }

    const orHit = terms.find(({ match }) => match(title));
    if (orHit) {
      dropped.push({ ...o, droppedBecause: orHit.term });
      continue;
    }

    const groupHit = groups.find(({ matchers }) =>
      matchers.every((m) => m(title)),
    );
    if (groupHit) {
      dropped.push({ ...o, droppedBecause: groupHit.label });
      continue;
    }

    const strictHit = strict.find(
      ({ match, exceptions }) =>
        match(title) && !exceptions.some((re) => re.test(title)),
    );
    if (strictHit) {
      dropped.push({ ...o, droppedBecause: `strict:${strictHit.term}` });
      continue;
    }

    kept.push(o);
  }
  return { kept, dropped };
}
