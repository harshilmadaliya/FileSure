import { useState, type RefObject } from "react";
import { ArrowUpLeft, Search, X } from "lucide-react";
import { matchedValue, type Match } from "../lib/search";
import MatchedText from "./matched-text";

type Props = {
  input: RefObject<HTMLInputElement | null>;
  query: string;
  matches: Match[];
  onChange: (value: string) => void;
  onChoose: (value: string) => void;
};

function completions(matches: Match[]) {
  const unique = new Map<string, Match>();
  for (const match of matches) {
    const value = matchedValue(match);
    const previous = unique.get(value);
    if (!previous || match.score > previous.score) unique.set(value, match);
  }
  return [...unique.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}

export default function SearchField({ input, query, matches, onChange, onChoose }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = open && query.trim() ? completions(matches) : [];
  const visible = options.length > 0;

  function hide() {
    setOpen(false);
    setActive(-1);
  }
  function choose(match: Match) {
    hide();
    onChoose(matchedValue(match));
  }

  return <div className="search-field flex min-w-0 flex-1 items-center">
    <Search size={23} className="shrink-0"/>
    <input ref={input} value={query}
      placeholder="Company name, former name, or CIN" aria-label="Company name, former name, or company number (CIN)"
      role="combobox" aria-autocomplete="list" aria-expanded={visible}
      aria-controls={visible ? "company-options" : undefined}
      aria-activedescendant={options[active] ? "option-" + active : undefined}
      autoComplete="off" maxLength={120} spellCheck={false} enterKeyHint="search"
      onChange={e => {
        setOpen(true);
        setActive(-1);
        onChange(e.target.value);
      }}
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={hide}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Escape") {
          if (visible) hide();
          else onChange("");
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          if (!query.trim() || !matches.length) return;
          e.preventDefault();
          const length = visible ? options.length : completions(matches).length;
          setOpen(true);
          const next = e.key === "ArrowDown" ? (active + 1) % length : active <= 0 ? length - 1 : active - 1;
          setActive(next);
          requestAnimationFrame(() => document.getElementById("option-" + next)?.scrollIntoView({ block: "nearest" }));
        } else if (e.key === "Enter" && options[active]) {
          e.preventDefault();
          choose(options[active]);
        }
      }}/>
    {query ? <button className="icon-button" type="button" aria-label="Clear search"
      onClick={() => { onChange(""); input.current?.focus(); }}><X size={18}/></button> : <kbd>/</kbd>}
    {visible && <div className="suggestions">
      <div className="suggestion-heading flex items-center justify-between">
        {options[0].suggestion ? "Closest suggestions" : "Suggested searches"}
        <button type="button" tabIndex={-1} aria-label="Hide suggestions"
          onMouseDown={e => e.preventDefault()} onClick={hide}
          className="px-1 py-1 text-blue-700 hover:underline">Hide</button>
      </div>
      <ul id="company-options" role="listbox" aria-label="Company suggestions">
        {options.map((match, i) => <li id={"option-" + i} key={matchedValue(match)}
          role="option" aria-selected={i === active}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(match)}>
          <Search size={16}/>
          <span className="min-w-0">
            <MatchedText value={matchedValue(match)} query={query} byNumber={match.byNumber}/>
            {(match.former || match.byNumber) && <small className="block text-slate-500">
              {match.former && "Now "}{match.company.name}
            </small>}
          </span>
          <ArrowUpLeft className="ml-auto" size={17}/>
        </li>)}
      </ul>
    </div>}
  </div>;
}
