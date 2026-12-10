const TITLES = new Set([
  'mr',
  'mrs',
  'ms',
  'miss',
  'dr',
  'shri',
  'smt',
  'shree',
  'kumari',
  'late',
]);

export function normalizeDemoName(name) {
  if (typeof name !== 'string') return [];
  const cleaned = name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned.split(/\s+/).filter((t) => t && !TITLES.has(t));
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function matchToken(t1, t2) {
  if (t1 === t2) return { matched: true, kind: 'exact' };
  if ((t1.length === 1 && t2.startsWith(t1)) || (t2.length === 1 && t1.startsWith(t2))) {
    return { matched: true, kind: 'initial' };
  }
  const maxLen = Math.max(t1.length, t2.length);
  const threshold = maxLen >= 8 ? 2 : maxLen >= 4 ? 1 : 0;
  if (threshold > 0 && levenshtein(t1, t2) <= threshold) {
    return { matched: true, kind: 'typo' };
  }
  return { matched: false, kind: 'none' };
}

export function compareDemoNames(nameA, nameB) {
  const tokensA = normalizeDemoName(nameA);
  const tokensB = normalizeDemoName(nameB);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return {
      status: 'incomplete',
      label: 'Enter both names',
      reason: 'Provide names on both documents to compare.',
      score: 0,
    };
  }

  if (tokensA.join(' ') === tokensB.join(' ')) {
    return {
      status: 'exact',
      label: 'Exact match',
      reason: 'Identical after normalization (case, titles, punctuation).',
      score: 100,
    };
  }

  if (tokensA.join('') === tokensB.join('')) {
    return {
      status: 'partial',
      label: 'Partial match',
      reason: 'Same name parts with spacing differences (e.g. Mohan Lal vs Mohanlal).',
      score: 90,
    };
  }

  if ([...tokensA].sort().join(' ') === [...tokensB].sort().join(' ')) {
    return {
      status: 'partial',
      label: 'Partial match',
      reason: 'Same name parts in swapped order.',
      score: 88,
    };
  }

  const shorter = tokensA.length <= tokensB.length ? tokensA : tokensB;
  const longer = tokensA.length <= tokensB.length ? tokensB : tokensA;

  if (shorter.length === 1 && shorter[0].length === 1 && longer.length > 1) {
    return {
      status: 'mismatch',
      label: 'Mismatch',
      reason: 'Single initial cannot reliably match a multi-word full name.',
      score: 20,
    };
  }

  const used = new Set();
  const kinds = [];
  for (const tok of shorter) {
    let foundIdx = -1;
    let foundKind = 'none';
    for (let j = 0; j < longer.length; j += 1) {
      if (used.has(j)) continue;
      const m = matchToken(tok, longer[j]);
      if (m.matched) {
        foundIdx = j;
        foundKind = m.kind;
        if (m.kind === 'exact') break;
      }
    }
    if (foundIdx === -1) {
      return {
        status: 'mismatch',
        label: 'Mismatch',
        reason: 'Names differ significantly and risk rejection.',
        score: 0,
      };
    }
    used.add(foundIdx);
    kinds.push(foundKind);
  }

  const notes = [];
  if (shorter.length < longer.length) notes.push('missing middle/surname part');
  if (kinds.includes('initial')) notes.push('initial vs full name');
  if (kinds.includes('typo')) notes.push('minor spelling typo');

  return {
    status: 'partial',
    label: 'Partial match',
    reason: `Clerical variation detected (${notes.join(', ') || 'formatting difference'}).`,
    score: 82,
  };
}

export function parseDemoDate(input) {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  if (!raw) return null;

  let year;
  let month;
  let day;

  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmyMatch = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else {
    return null;
  }

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return { year, month, day, iso: `${year}-${mm}-${dd}` };
}

export function compareDemoDates(dobA, dobB) {
  const hasA = typeof dobA === 'string' && dobA.trim() !== '';
  const hasB = typeof dobB === 'string' && dobB.trim() !== '';

  if (!hasA || !hasB) {
    return {
      status: 'incomplete',
      label: 'Enter both dates',
      reason: 'Use DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD.',
    };
  }

  const parsedA = parseDemoDate(dobA);
  const parsedB = parseDemoDate(dobB);
  if (!parsedA || !parsedB) {
    return {
      status: 'invalid',
      label: 'Invalid date',
      reason: 'Check date format (DD/MM/YYYY or YYYY-MM-DD) and calendar validity.',
    };
  }

  if (parsedA.iso === parsedB.iso) {
    return {
      status: 'exact',
      label: 'Exact DOB match',
      reason: `Both resolve to ${parsedA.iso}.`,
    };
  }

  if (
    parsedA.year === parsedB.year &&
    parsedA.month === parsedB.day &&
    parsedA.day === parsedB.month &&
    parsedA.month !== parsedA.day
  ) {
    return {
      status: 'day_month_swap',
      label: 'DOB day/month swap',
      reason: `Day and month are swapped (${parsedA.iso} vs ${parsedB.iso}).`,
    };
  }

  if (parsedA.year !== parsedB.year) {
    return {
      status: 'different_year',
      label: 'Different birth year',
      reason: `Birth year differs (${parsedA.year} vs ${parsedB.year}).`,
    };
  }

  return {
    status: 'mismatch',
    label: 'DOB mismatch',
    reason: `Dates do not match (${parsedA.iso} vs ${parsedB.iso}).`,
  };
}

export function evaluateDemoComparison({ nameA, nameB, dobA, dobB }) {
  const nameResult = compareDemoNames(nameA, nameB);
  const dateResult = compareDemoDates(dobA, dobB);

  let readiness = 100;
  if (nameResult.status === 'partial') readiness -= 10;
  else if (nameResult.status === 'mismatch') readiness -= 40;
  else if (nameResult.status === 'incomplete') readiness -= 20;

  if (
    dateResult.status === 'day_month_swap' ||
    dateResult.status === 'different_year' ||
    dateResult.status === 'mismatch'
  ) {
    readiness -= 45;
  } else if (dateResult.status === 'invalid' || dateResult.status === 'incomplete') {
    readiness -= 15;
  }

  return {
    nameResult,
    dateResult,
    readinessScore: Math.max(0, Math.min(100, readiness)),
  };
}
