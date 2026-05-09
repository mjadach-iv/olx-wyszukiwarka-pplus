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

export function filterOffers(
  offers,
  excludeTerms = [],
  excludeAllGroups = [],
  keywords = '',
) {
  const terms = normalizeTerms(excludeTerms);
  const groups = parseGroups(excludeAllGroups);
  const required = String(keywords || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const kept = [];
  const dropped = [];
  for (const o of offers) {
    const title = (o.title || '').toLowerCase();

    if (required.length && !required.every((t) => title.includes(t))) {
      dropped.push({ ...o, droppedBecause: `title-missing:${required.join(' ')}` });
      continue;
    }

    const orHit = terms.find((t) => title.includes(t));
    if (orHit) {
      dropped.push({ ...o, droppedBecause: orHit });
      continue;
    }

    const groupHit = groups.find((g) => g.every((t) => title.includes(t)));
    if (groupHit) {
      dropped.push({ ...o, droppedBecause: groupHit.join('+') });
      continue;
    }

    kept.push(o);
  }
  return { kept, dropped };
}
