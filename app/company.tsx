import { Bookmark, Check, ChevronRight, Copy, X } from "lucide-react";
import { useState } from "react";
import type { Company } from "../lib/companies";
import type { Match } from "../lib/search";

const marks = [
  <path key="bolt" d="M18 1 3 18h10L10 31l19-20H18l4-10z"/>,
  <path key="cross" d="M12 2h8a2 2 0 0 1 2 2v6h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6v6a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-6H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h6V4a2 2 0 0 1 2-2Z"/>,
  <path key="layers" d="m16 1 15 8-15 8L1 9zm-15 15 4-2 11 6 11-6 4 2-15 8zm0 7 4-2 11 6 11-6 4 2-15 8z"/>,
  <g key="bloom">{[0,60,120,180,240,300].map(angle =>
    <ellipse key={angle} cx="16" cy="8.5" rx="4.4" ry="7.5" transform={`rotate(${angle} 16 16)`}/>)}
    <circle cx="16" cy="16" r="4" fill="white"/></g>,
  <path key="leaf" d="M4 4c12 0 14 6 13 13C7 18 4 12 4 4Zm24 6c0 11-5 16-13 16l-2 5H9c2-6 7-10 12-13-3 1-6 3-8 5 1-8 7-12 15-13Z"/>,
  <path key="wave" d="M1 14Q7 1 16 9T31 6Q25 21 16 14T1 14ZM1 24Q7 11 16 19T31 16Q25 31 16 24T1 24Z"/>,
  <path key="tower" d="M3 29V15l7-4v18zm10 0V5l7-4v28zm10 0V12l7 4v13z"/>,
  <path key="peak" d="m1 26 12-22 5 8-8 14zm13 0 9-16 9 16z"/>,
];
const colors = [
  ["#e8f0ff","#2964ee"], ["#dcf7f1","#099d86"], ["#f0eaff","#8054dc"],
  ["#ffefdf","#eb812a"], ["#e6f6e9","#32a45e"], ["#e1f4ff","#218bcb"],
  ["#ffe8ee","#d9577f"], ["#e7eaff","#5366d2"],
];
const sectors = ["Electricals", "Healthcare", "Software", "Foods", "Agro", "Textiles", "Infra", "Steels"];

function Mark({ name }: { name: string }) {
  const sector = sectors.indexOf(name.split(" ")[1]);
  const i = sector >= 0 ? sector : name.charCodeAt(0) % marks.length;
  return <span className="mark grid shrink-0 place-items-center rounded-[11px]" style={{backgroundColor: colors[i][0], color: colors[i][1]}}>
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 32 32" fill="currentColor">{marks[i]}</svg>
  </span>;
}

const statusColors: Record<string, string> = {
  Active: "bg-[#e3f8ef] text-[#097952] before:bg-[#0cb278]",
  "Strike Off": "bg-[#ffebeb] text-[#c2353c] before:bg-[#ee5358]",
  Amalgamated: "bg-[#eeeaff] text-[#6949b9] before:bg-[#8966df]",
  "Under Liquidation": "bg-[#fff3d9] text-[#945700] before:bg-[#ee9b11]",
};

export function Status({ value }: { value: string }) {
  return <span className={`badge ${statusColors[value]}`}>{value}</span>;
}

export const date = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
export const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function Cin({ number }: { number: string }) {
  return <>{number.slice(0, -6)}<strong className="font-semibold text-slate-700">{number.slice(-6)}</strong></>;
}

type SaveProps = { saved: boolean; onSave: () => void };

type ResultProps = SaveProps & {
  match: Match;
  onOpen: () => void;
  selected: boolean;
  full: boolean;
  onCompare: () => void;
};

export function CompanyResult({ match, onOpen, saved, onSave, selected, full, onCompare }: ResultProps) {
  const { company, former, similarNumber } = match;
  return <li className={selected ? "result comparing" : "result"}>
    <div className="company-cell flex min-w-0 items-center gap-4">
      <Mark name={company.name}/>
      <div className="min-w-0">
        <button className="company-link text-left font-semibold" onClick={onOpen}>
          {company.name}<span className="sr-only">, {company.company_number}</span>
        </button>
        <p className="cin"><Cin number={company.company_number}/></p>
        {similarNumber && <p className="mt-1 text-[13px] text-blue-700">Similar CIN</p>}
        {company.old_name && <p className={`mt-1 text-[13px] ${former ? "text-blue-700" : "text-slate-500"}`}>Formerly {company.old_name}</p>}
      </div>
    </div>
    <span className="place">{company.state}</span>
    <time dateTime={company.incorporated}>{date.format(new Date(company.incorporated))}</time>
    <span className="capital"><span>Paid-up capital </span>{money.format(company.paid_up_capital_inr)}</span>
    <Status value={company.status}/>
    <label className="compare-option" title={full && !selected ? "Remove a company to compare another" : "Compare companies"}>
      <input type="checkbox" checked={selected} disabled={full && !selected} onChange={onCompare}
        aria-label={`Compare ${company.name}, ${company.company_number}`}/>
      <span>Compare</span>
    </label>
    <div className="actions flex items-center justify-end">
      <button className="icon-button relative" aria-label={`${saved ? "Unsave" : "Save"} ${company.name}`} title={saved ? "Remove from saved" : "Save company"} aria-pressed={saved} onClick={onSave}>
        <Bookmark size={19} fill={saved ? "currentColor" : "none"}/>
      </button>
      <ChevronRight aria-hidden="true" size={19} className="detail-arrow"/>
    </div>
  </li>;
}

export function CompanyDetails({ company, saved, onSave, close }: SaveProps & { company: Company; close: () => void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(company.company_number);
      setCopied(true);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById("detail-cin")!);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
  }
  return <>
    <div className="flex items-center justify-between">
      <Mark name={company.name}/>
      <button aria-label="Close" className="icon-button" onClick={close}><X size={21}/></button>
    </div>
    <h2 id="dialog-title" className="mt-5 mb-2 text-2xl font-semibold tracking-tight">{company.name}</h2>
    <Status value={company.status}/>
    <dl className="mt-6 space-y-4 text-[15px]">
      {company.old_name && <div><dt>Former name</dt><dd>{company.old_name}</dd></div>}
      <div><dt>Company number (CIN)</dt>
        <dd className="flex items-center gap-2"><span id="detail-cin">{company.company_number}</span>
          <button onClick={copy} aria-label="Copy company number" className="flex items-center gap-1 text-xs text-blue-700">
            {copied ? <><Check size={15}/> Copied</> : <Copy size={16}/>}
          </button>
        </dd>
      </div>
      <div className="grid grid-cols-2">
        <div><dt>State</dt><dd>{company.state}</dd></div>
        <div><dt>Incorporated</dt><dd>{date.format(new Date(company.incorporated))}</dd></div>
      </div>
      <div><dt>Paid-up capital</dt><dd>{money.format(company.paid_up_capital_inr)}</dd></div>
    </dl>
    <button className="primary mt-7 flex w-full items-center justify-center gap-2" onClick={onSave}><Bookmark size={17} fill={saved ? "currentColor" : "none"}/>{saved ? "Remove from saved" : "Save company"}</button>
  </>;
}
