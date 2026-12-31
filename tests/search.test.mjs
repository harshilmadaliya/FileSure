import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCompanies } from "../lib/companies.ts";
import { characterMatcher, indexCompanies, matchedValue, searchCompanies } from "../lib/search.ts";

const companies = readCompanies(readFileSync(new URL("../companies.csv", import.meta.url), "utf8"));
const search = searchCompanies.bind(null, indexCompanies(companies));

test("loads the entire CSV and keeps identical company names separate", () => {
  assert.equal(companies.length, 600);
  assert.equal(new Set(companies.map(c => c.company_number)).size, 600);
  assert.equal(companies.filter(c => c.old_name).length, 90);
  const matches = search("Kaveriya Trading Pvt. Ltd.");
  assert.equal(matches.filter(m => m.score === 100 && !m.former).length, 5);
});

test("tolerates spelling errors, punctuation and abbreviations", () => {
  for (const query of ["kaverya elecricals", "Kaveriya elecr", "kaver1ya electricals", "KaveriyaElectricals", "electricals kaveriya", "Kaveriya Electricals LTD."]) {
    assert.equal(search(query)[0].company.name, "Kaveriya Electricals Limited");
  }
  const result = search("Harbuorly Electricals Pvt Ltd");
  assert.ok(result.some(m => m.former && m.company.company_number === "U16488TG1997PTC100685"));
});

test("finds an exact CIN, a partial CIN and one typo", () => {
  assert.equal(search("U52577TN2024PLC110412")[0].similarNumber, false);
  assert.equal(search("U52577TN2024PLC110413")[0].similarNumber, true);
  for (const query of ["cin: u52577 tn 2024 plc110412", "110412", "U52577TN2024PLC110413", "U52577TN024PLC110412"]) {
    assert.equal(search(query)[0].company.company_number, "U52577TN2024PLC110412");
  }
});

test("combines filters, sorting and empty results", () => {
  const results = search("", "Kerala", "Active", "Oldest first");
  assert.ok(results.length > 1);
  assert.ok(results.every(m => m.company.state === "Kerala" && m.company.status === "Active"));
  assert.ok(results[0].company.incorporated < results.at(-1).company.incorporated);
  assert.equal(search("U52577TN2024PLC110412", "Kerala").length, 0);
  assert.equal(search("zzzzunknown").length, 0);
  assert.equal(search("!!!").length, 0);
});

function highlighted(match) {
  const name = match.former ? match.company.old_name : match.company.name;
  const tokens = name.match(/[a-z0-9]+/gi);
  return (match.differences ?? []).map(i => tokens[i]);
}

test("highlights only distinguishing words while typing a name or a typo", () => {
  for (const query of ["Kav", "Kaveriya", "kaverya"]) {
    const matches = search(query);
    assert.deepEqual(matches.slice(0, 4).map(highlighted), [
      ["Electricals"], ["Trading"], ["Foods"], ["Logistics"],
    ]);
    assert.ok(matches.every(m => highlighted(m).length === 1));
    assert.deepEqual(highlighted(matches.find(m => m.former)), ["Chemicals"]);
  }
  assert.ok(search("foods").every(m => m.differences?.[0] === 0));
});

test("only highlights a suffix when it distinguishes otherwise matching names", () => {
  const matches = search("Kaveriya Electricals");
  assert.deepEqual(matches.map(highlighted), [[], ["Private"], ["Private"]]);
  const trading = search("Kaveriya Trading");
  assert.deepEqual(highlighted(trading.find(m => m.company.name.includes("India"))), ["India"]);
  assert.ok(trading.filter(m => !m.company.name.includes("India")).every(m => !m.differences));
});

test("leaves browsing, CIN searches, identical names and single matches unmarked", () => {
  for (const matches of [search(""), search("2024"), search("Kaveriya Logistics"),
    search("Kaveriya Trading", "Karnataka")]) {
    assert.ok(matches.length > 0);
    assert.ok(matches.every(m => !m.differences));
  }
});

const typing = (query, state = "", status = "") =>
  search(query, state, status, "Relevance", "typing");

test("suggests nearby companies until submission and keeps real typo matches", () => {
  for (const query of ["kax", "kaverzzzz", "zzzzunknown", "!!!"]) {
    const suggestions = typing(query);
    assert.ok(suggestions.length > 0 && suggestions.length <= 5);
    assert.ok(suggestions.every(m => m.suggestion));
    assert.deepEqual(search(query), []);
  }
  assert.match(matchedValue(typing("kaverzzzz")[0]), /^Kaveriya /);
  assert.equal(matchedValue(typing("Kaveriya trd")[0]), "Kaveriya Trading Private Limited");
  assert.equal(matchedValue(search("kaverya")[0]), "Kaveriya Electricals Limited");
  assert.deepEqual(typing("kaverya"), search("kaverya"));
});

test("suggestions respect state, status and the available directory", () => {
  const suggestions = typing("kaverzzzz", "Karnataka", "Active");
  assert.ok(suggestions.length > 0);
  assert.ok(suggestions.every(({company}) => company.state === "Karnataka" && company.status === "Active"));
  assert.deepEqual(searchCompanies([], "kaverzzzz", "", "", "Relevance", "typing"), []);
});

test("highlights matching characters in the name, former name or CIN", () => {
  for (const [query, expected] of [
    ["k", "K"], ["KAV", "Kav"], ["kaverya", "Kaverya"], ["Kaverzzzz", "Kaver"],
    ["Kaveriya Elec", "KaveriyaElec"], ["U5", "U5"], ["CIN: 110412", "110412"],
    ["Harbuorly Electricals Pvt Ltd", "HarburlyElectricalsPvtLtd"],
  ]) {
    const match = typing(query)[0];
    const value = matchedValue(match);
    const { hits } = characterMatcher(query, match.byNumber)(value);
    assert.equal([...value].filter((_, i) => hits.has(i)).join(""), expected, query);
  }
});
