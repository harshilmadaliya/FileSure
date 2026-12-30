"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownWideNarrow, Bookmark, ChevronDown, ChevronLeft, ChevronRight, CircleDot,
  CircleHelp, LayoutGrid, List, MapPin, Search, SearchX, X,
} from "lucide-react";
import type { Company } from "../lib/companies";
import { indexCompanies, searchCompanies, type Sort } from "../lib/search";
import { CompanyDetails, CompanyResult } from "./company";
import Skyline from "./skyline";

const pageSize = 12;
const storageKey = "filesure.saved";
const sorts: Sort[] = ["Newest first", "Oldest first", "Name A–Z", "Name Z–A"];

function Select({ label, value, options, change, children, all }: {
  label: string; value: string; options: string[]; change: (value: string) => void;
  children: ReactNode; all?: string;
}) {
  return <label className={`select-box ${all && value ? "selected" : ""}`}>
    {children}<span>{value || all}</span><ChevronDown size={16}/>
    <select aria-label={label} value={value} onChange={e => change(e.target.value)}>
      {all && <option value="">{all}</option>}
      {options.map(item => <option key={item}>{item}</option>)}
    </select>
  </label>;
}

function Modal({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} onCancel={close} aria-labelledby="dialog-title"
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="p-6 sm:p-8">{children}</div>
  </dialog>;
}

export default function Directory({ companies }: { companies: Company[] }) {
  const index = useMemo(() => indexCompanies(companies), [companies]);
  const states = useMemo(() => [...new Set(companies.map(c => c.state))].sort(), [companies]);
  const statuses = useMemo(() => [...new Set(companies.map(c => c.status))].sort(), [companies]);
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<Sort>("Relevance");
  const [grid, setGrid] = useState(false);
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [modal, setModal] = useState<Company | "tips" | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(stored)) setSaved(stored.filter(id => companies.some(c => c.company_number === id)));
    } catch { /* The directory also works when storage is unavailable. */ }
    function shortcut(e: KeyboardEvent) {
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector("dialog") && e.target !== input.current) {
        e.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [companies]);

  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter(v => v !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Session only. */ }
  }
  function updateQuery(value: string) {
    setPage(1);
    setQuery(value);
    if (!value.trim()) setSort("Relevance");
  }
  function reset() {
    updateQuery("");
    setState("");
    setStatus("");
  }
  function openSection(onlySaved: boolean) {
    setSavedOnly(onlySaved);
    reset();
  }
  function goToPage(next: number) {
    setPage(next);
    results.current?.scrollIntoView({block: "start"});
  }
  function close() { setModal(null); }

  const filtered = Boolean(query.trim() || state || status);
  const matches = useMemo(() => {
    const source = savedOnly ? index.filter(entry => saved.includes(entry.company.company_number)) : index;
    return searchCompanies(source, query, state, status, sort);
  }, [index, query, state, status, sort, saved, savedOnly]);
  const pages = Math.ceil(matches.length / pageSize);
  const current = Math.min(page, pages || 1);
  const start = (current - 1) * pageSize;
  const noSaved = savedOnly && !saved.length;
  const heading = filtered ? "Search results" : savedOnly ? "Saved companies" : "All companies";

  return <>
    <header>
      <div className="wrap flex h-full items-center">
        <a href="/" className="brand flex items-center" aria-label="FileSure home">
          <svg width="37" height="37" viewBox="0 0 36 36" aria-hidden="true">
            <path fill="#215cf4" d="M3 9 14 3h20l-6 8H12v18l-9 5z"/>
            <path fill="#1344cd" d="M3 9l9 2v18l-9 5z"/>
            <path fill="#4489ff" d="M15 14h14l-6 8h-8z"/>
          </svg>FileSure
        </a>
        <nav className="flex h-full items-stretch" aria-label="Directory">
          <button aria-current={!savedOnly ? "page" : undefined} onClick={() => openSection(false)}><Search size={18}/>Search</button>
          <button aria-current={savedOnly ? "page" : undefined} onClick={() => openSection(true)}><Bookmark size={18}/>Saved{saved.length > 0 && <span className="count">{saved.length}</span>}</button>
        </nav>
        <button className="tips ml-auto flex items-center gap-2" aria-label="Search tips" onClick={() => setModal("tips")}><CircleHelp size={18}/><span>Search tips</span></button>
      </div>
    </header>
    <main>
      <section className="hero">
        <Skyline/>
        <div className="wrap relative">
          <h1>{savedOnly ? "Saved companies" : "Find a company"}</h1>
          <p>{savedOnly ? "Companies you’ve bookmarked on this device." : `Search ${companies.length.toLocaleString("en-IN")} Indian companies.`}</p>
          <form role="search" onSubmit={e => { e.preventDefault(); goToPage(1); }}>
            <div className="search-field flex min-w-0 flex-1 items-center">
              <Search size={23} className="shrink-0"/>
              <input ref={input} value={query} onChange={e => updateQuery(e.target.value)}
                placeholder="Company name, former name, or CIN" aria-label="Company name, former name, or company number (CIN)"
                autoComplete="off" maxLength={120} spellCheck={false} onKeyDown={e => { if (e.key === "Escape") updateQuery(""); }}/>
              {query ? <button className="icon-button" type="button" aria-label="Clear search" onClick={() => {updateQuery(""); input.current?.focus();}}><X size={18}/></button> : <kbd>/</kbd>}
            </div>
            <Select label="State" value={state} options={states} all="All states" change={v => {setState(v); setPage(1);}}><MapPin size={18}/></Select>
            <Select label="Status" value={status} options={statuses} all="All statuses" change={v => {setStatus(v); setPage(1);}}><CircleDot size={18}/></Select>
            <button type="submit" className="primary">Search</button>
          </form>
        </div>
      </section>

      <section className="wrap results" ref={results} aria-label="Company results">
        <div className="toolbar flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 aria-live="polite" className="flex items-center gap-2.5">{heading} <span className="count">{matches.length}</span></h2>
            {filtered && <button onClick={reset} className="clear">Clear all</button>}
          </div>
          {matches.length > 0 && <div className="tools flex items-center gap-3">
            <Select label="Sort by" options={query.trim() ? ["Relevance", ...sorts] : sorts}
              value={sort === "Relevance" && !query.trim() ? "Newest first" : sort}
              change={v => {setSort(v as Sort); setPage(1);}}>
              <ArrowDownWideNarrow size={17}/>
            </Select>
            <div className="layout-buttons flex">
              <button aria-label="List view" aria-pressed={!grid} onClick={() => setGrid(false)}><List size={19}/></button>
              <button aria-label="Grid view" aria-pressed={grid} onClick={() => setGrid(true)}><LayoutGrid size={18}/></button>
            </div>
          </div>}
        </div>

        {matches.length ? <>
          <div className={grid ? "cards" : "table-box"}>
            {!grid && <div className="table-heading" aria-hidden="true">
              <span>Company</span><span>State</span><span>Incorporated</span><span>Status</span>
            </div>}
            <ul>
              {matches.slice(start, start + pageSize).map(match => {
                const id = match.company.company_number;
                return <CompanyResult key={id} match={match} saved={saved.includes(id)}
                  onSave={() => toggleSaved(id)} onOpen={() => setModal(match.company)}/>;
              })}
            </ul>
          </div>
          <div className="pagination flex flex-wrap items-center justify-between gap-4">
            <p>Showing {start + 1}–{Math.min(start + pageSize, matches.length)} of {matches.length}</p>
            {pages > 1 && <div className="flex items-center gap-1">
              <button aria-label="Previous page" disabled={current === 1} onClick={() => goToPage(current-1)}><ChevronLeft size={17}/></button>
              {Array.from({length: pages}, (_, i) => i+1).map(n => {
                if (n !== 1 && n !== pages && Math.abs(current - n) > 1) {
                  return Math.abs(current - n) === 2 ? <span key={n}>…</span> : null;
                }
                return <button key={n} aria-current={current === n ? "page" : undefined} onClick={() => goToPage(n)}>{n}</button>;
              })}
              <button aria-label="Next page" disabled={current === pages} onClick={() => goToPage(current+1)}><ChevronRight size={17}/></button>
            </div>}
          </div>
        </> : <div className="empty flex flex-col items-center text-center">
          <div className="mb-4 rounded-full bg-blue-50 p-4 text-blue-600">{noSaved ? <Bookmark size={28}/> : <SearchX size={30}/>}</div>
          <h3 className="text-xl font-semibold">{noSaved ? "No saved companies yet" : "No companies found"}</h3>
          <p className="mt-2 max-w-md text-[15px] text-slate-600">{noSaved ? "Select the bookmark beside a company to save it here." :
            "Check the spelling or company number, try fewer words, or remove the state and status filters."}</p>
          <button className="primary mt-6" onClick={() => { if(noSaved) setSavedOnly(false); reset(); input.current?.focus(); }}>{noSaved ? "Browse companies" : "Clear search and filters"}</button>
        </div>}
      </section>
    </main>
    {modal && <Modal close={close}>
      {modal === "tips" ? <>
        <div className="flex items-center justify-between">
          <h2 id="dialog-title" className="text-2xl font-semibold">Search tips</h2>
          <button aria-label="Close" className="icon-button" onClick={close}><X size={21}/></button>
        </div>
        <ul className="mt-5 list-disc space-y-4 pl-5 leading-relaxed text-slate-600 marker:text-blue-500">
          <li>Try a few words from a current or former name, like <strong>Everline Foods</strong>. Minor spelling mistakes are fine.</li>
          <li>Use a company identification number (CIN), like <strong>{companies[0].company_number}</strong>, or its last six digits.</li>
          <li>Use state and status to narrow your results. Open a company to check its CIN and paid-up capital.</li>
          <li>Press <kbd>/</kbd> to jump to the search field.</li>
        </ul>
      </> : <CompanyDetails company={modal} close={close} saved={saved.includes(modal.company_number)} onSave={() => toggleSaved(modal.company_number)}/>}
    </Modal>}
  </>;
}
