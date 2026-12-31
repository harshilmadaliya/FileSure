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
  differences?: number[];
};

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
): Match[] {
  const text = words(query);
  if (query.trim() && !text) return [];
  const compact = text.replaceAll(" ", "").replace(/^cin(?=.*\d)/, "");
  const byNumber = /\d.*\d/.test(compact) || /^\d$/.test(compact) || /^(ptc|plc)$/.test(compact);
  const nameScore = nameMatcher(text);
  const results: Match[] = [];
  for (const entry of index) {
    const { company } = entry;
    if ((state && company.state !== state) || (status && company.status !== status)) continue;
    const current = !text ? 1 : byNumber ? numberScore(entry.number, compact) : nameScore(entry.current);
    const old = !text || byNumber ? 0 : nameScore(entry.former);
    const score = Math.max(current, old);
    if (score) results.push({ company, score, former: old > current, similarNumber: byNumber && score < 90 });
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
