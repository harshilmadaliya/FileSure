import { characterMatcher } from "../lib/search";

type Props = {
  value: string;
  query: string;
  byNumber?: boolean;
  differences?: number[];
};

export default function MatchedText({ value, query, byNumber, differences }: Props) {
  if (!query.trim()) return value;
  const { hits } = characterMatcher(query, byNumber)(value);
  let offset = 0;
  // Keep punctuation and word boundaries exactly as they appear in the CSV.
  return value.split(/([a-z0-9]+)/i).map((part, i) => {
    const start = offset;
    offset += part.length;
    if (i % 2 === 0) return part;
    const runs = [];
    for (let from = start; from < offset;) {
      const matched = hits.has(from);
      let to = from + 1;
      while (to < offset && hits.has(to) === matched) to++;
      const text = value.slice(from, to);
      runs.push(matched ? <mark className="query-hit" key={from}>{text}</mark> : text);
      from = to;
    }
    if (differences?.includes((i - 1) / 2) && runs.length === 1 && !hits.has(start)) {
      return <mark className="name-difference" key={i}>{part}</mark>;
    }
    return runs;
  });
}
