import type { Company } from "./companies";

const suffixes = new Set(["private", "limited", "india"]);

function words(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
    .replace(/\bpvt\b/g, "private").replace(/\bltd\b/g, "limited");
}

export function indexCompanies(companies: Company[]) {
  return companies.map(company => ({
    company,
    current: words(company.name),
    former: words(company.old_name),
    number: company.company_number.toLowerCase(),
  }));
}

// Optimal string alignment distance includes adjacent transpositions.
function distance(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let before = prev;
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, prev[j] + 1,
        prev[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 2] === b[j - 1] && a[i - 1] === b[j - 2]) {
        next[j] = Math.min(next[j], before[j - 2] + 1);
      }
    }
    before = prev;
    prev = next;
  }
  return prev[b.length];
}

function numberScore(number: string, query: string) {
  if (number === query) return 100;
  if (number.includes(query)) return 90;
  if (query.length < 6 || query.length > number.length + 2) return 0;
  if (query.length >= number.length - 2) {
    return distance(number, query) <= 2 ? 70 : 0;
  }
  for (let i = 0; i <= number.length - query.length; i++) {
    if (distance(number.slice(i, i + query.length), query) <= 1) return 60;
  }
  return 0;
}

function nameMatcher(query: string) {
  const compact = query.replaceAll(" ", "");
  const terms = query.split(" ");
  const core = terms.filter(t => !suffixes.has(t));
  const required = core.length ? core : terms;
  // The same words appear across many records. Compare each pair once per query.
  const scores = new Map<string, number>();
  function similarity(term: string, word: string) {
    if (term === word) return 70;
    if (word.startsWith(term)) return 60;
    if (term.length < 3 || term.length > word.length + 2) return 0;
    const key = term + ":" + word;
    if (!scores.has(key)) {
      if (term.length >= 4 && term.length < word.length &&
          distance(term, word.slice(0, term.length)) === 1) {
        scores.set(key, 42);
        return 42;
      }
      const edits = distance(term, word);
      scores.set(key, edits <= (term.length >= 7 ? 2 : 1) ? 50 - edits * 5 : 0);
    }
    return scores.get(key)!;
  }

  return (name: string) => {
    if (!name) return 0;
    if (name === query) return 100;
    const joined = name.replaceAll(" ", "");
    if (joined === compact) return 98;
    if (name.startsWith(query)) return 95;
    if (name.includes(query)) return 90;
    if (joined.includes(compact)) return 85;
    if (compact.length > 5 && Math.abs(joined.length - compact.length) <= 2
      && distance(joined, compact) <= 2) return 80;
    const tokens = name.split(" ");
    let score = 0;
    for (const term of required) {
      const best = Math.max(...tokens.map(token => similarity(term, token)));
      if (!best) return 0;
      score += best;
    }
    return score / required.length + terms.filter(t => tokens.includes(t)).length;
  };
}

export type Sort = "Relevance" | "Newest first" | "Oldest first" | "Name A–Z" | "Name Z–A";
export type Match = {
  company: Company;
  score: number;
  former: boolean;
  similarNumber: boolean;
  byNumber?: boolean;
  suggestion?: boolean;
  differences?: number[];
};

export function matchedValue(match: Match) {
  const { company, byNumber, former } = match;
  return byNumber ? company.company_number : former ? company.old_name : company.name;
}

// Local alignment rewards runs of correct letters and allows small gaps.
// Trace back only matching characters, so a misspelling never colors an unrelated letter.
function align(term: string, word: string) {
  // Pvt and Ltd can be entered or displayed in their expanded form.
  if (term === word || words(term) === words(word)) {
    const hits = term.length < word.length
      ? Array.from(term, letter => word.indexOf(letter))
      : Array.from(word, (_, i) => i);
    return { score: term.length * 4 + 1, hits };
  }
  const width = word.length + 1;
  const scores = new Int16Array((term.length + 1) * width);
  let best = 0;
  for (let i = 1; i <= term.length; i++) {
    for (let j = 1; j <= word.length; j++) {
      const cell = i * width + j;
      const diagonal = scores[cell - width - 1] + (term[i - 1] === word[j - 1] ? 4 : -2);
      scores[cell] = Math.max(0, diagonal, scores[cell - width] - 2, scores[cell - 1] - 2);
      if (scores[cell] > scores[best]) best = cell;
    }
  }
  const hits: number[] = [];
  for (let cell = best; scores[cell] > 0;) {
    const j = cell % width - 1;
    const i = Math.floor(cell / width) - 1;
    if (term[i] === word[j] && scores[cell] === scores[cell - width - 1] + 4) {
      hits.push(j);
      cell -= width + 1;
    } else if (scores[cell] === scores[cell - width] - 2) {
      cell -= width;
    } else if (scores[cell] === scores[cell - 1] - 2) {
      cell--;
    } else {
      cell -= width + 1;
    }
  }
  return { score: scores[best] + Number(hits.at(-1) === 0), hits };
}

// Use the same alignment for ranking suggestions and for painting the visible text.
export function characterMatcher(query: string, byNumber = false) {
  const tokens = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const compact = byNumber ? tokens.join("").replace(/^cin/, "") : tokens.join("");
  const cache = new Map<string, ReturnType<typeof align>>();
  return (value: string) => {
    const hits = new Set<number>();
    const parts = [...value.toLowerCase().matchAll(/[a-z0-9]+/g)];
    const joined = parts.map(p => p[0]).join("");
    const start = joined.indexOf(compact);
    if (start !== -1) {
      let index = 0;
      for (const part of parts) {
        for (let j = 0; j < part[0].length; j++, index++) {
          if (index >= start && index < start + compact.length) hits.add(part.index + j);
        }
      }
      return { hits, score: compact.length * 4 + Number(start === 0) };
    }
    let score = 0;
    for (const term of byNumber ? [compact] : tokens) {
      let best = { score: 0, hits: [] as number[] };
      let offset = 0;
      for (const part of parts) {
        const key = term + ":" + part[0];
        let result = cache.get(key);
        if (!result) {
          result = align(term, part[0]);
          cache.set(key, result);
        }
        if (result.score > best.score) {
          best = result;
          offset = part.index;
        }
      }
      score += best.score + Number(best.score > 0 && offset === 0);
      best.hits.forEach(i => hits.add(offset + i));
    }
    return { hits, score };
  };
}

// Compare the names that matched, including former names, before pagination.
function highlightDifferences(matches: Match[]) {
  const names = matches.map(({ company, former }) =>
    words(former ? company.old_name : company.name).split(" "));
  const groups = new Map<string, { count: number; common: string[] }>();
  for (const name of names) {
    for (const word of new Set(name)) {
      if (suffixes.has(word)) continue;
      const group = groups.get(word);
      if (group) {
        group.count++;
        group.common = group.common.filter(token => name.includes(token));
      } else {
        groups.set(word, { count: 1, common: name });
      }
    }
  }

  names.forEach((name, i) => {
    // A search can group names by a brand (Kaveriya) or a sector (Foods).
    const group = name.map(word => groups.get(word))
      .reduce((best, current) => (current?.count ?? 0) > (best?.count ?? 0) ? current : best);
    if (!group || group.count < 2) return;
    const different = name.flatMap((word, index) => group.common.includes(word) ? [] : [index]);
    const core = different.filter(index => !suffixes.has(name[index]));
    if (different.length) matches[i].differences = core.length ? core : different;
  });
}

export function searchCompanies(
  index: ReturnType<typeof indexCompanies>,
  query: string,
  state = "",
  status = "",
  sort: Sort = "Relevance",
  mode: "typing" | "submitted" = "submitted",
): Match[] {
  const text = words(query);
  const invalid = Boolean(query.trim() && !text);
  if (invalid && mode === "submitted") return [];
  const compact = text.replaceAll(" ", "").replace(/^cin(?=.*\d)/, "");
  const byNumber = (/\d.*\d/.test(compact) && !/^[a-z]{5}/.test(compact))
    || /^[ul]?\d$/.test(compact) || /^(ptc|plc)$/.test(compact);
  const nameScore = nameMatcher(text);
  const results: Match[] = [];
  const eligible = index.filter(({ company }) =>
    (!state || company.state === state) && (!status || company.status === status));
  for (const entry of invalid ? [] : eligible) {
    const { company } = entry;
    const current = !text ? 1 : byNumber ? numberScore(entry.number, compact) : nameScore(entry.current);
    const old = !text || byNumber ? 0 : nameScore(entry.former);
    const score = Math.max(current, old);
    if (score) results.push({ company, score, former: old > current, byNumber, similarNumber: byNumber && score < 90 });
  }
  // Loose guesses are useful while editing, but are never submitted as results.
  if (!results.length && mode === "typing" && query.trim()) {
    const match = characterMatcher(query, byNumber);
    const guesses = eligible.map(({ company }) => {
      const current = match(byNumber ? company.company_number : company.name).score;
      const old = !byNumber && company.old_name ? match(company.old_name).score : 0;
      return {
        company, score: Math.max(current, old), former: old > current,
        byNumber, similarNumber: byNumber, suggestion: true,
      };
    });
    return guesses.sort((a, b) => b.score - a.score || Number(a.former) - Number(b.former)
      || b.company.incorporated.localeCompare(a.company.incorporated)).slice(0, 5);
  }
  if (!byNumber && results.length > 1 && text.split(" ").some(t => t && !suffixes.has(t))) {
    highlightDifferences(results);
  }
  return results.sort((a, b) => {
    if (sort === "Relevance") {
      const difference = b.score - a.score || Number(a.former) - Number(b.former);
      if (difference) return difference;
    }
    const first = a.company, second = b.company;
    if (sort === "Name A–Z") return first.name.localeCompare(second.name);
    if (sort === "Name Z–A") return second.name.localeCompare(first.name);
    const date = second.incorporated.localeCompare(first.incorporated);
    return sort === "Oldest first" ? -date : date;
  });
}
