import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCompanies } from "../lib/companies.ts";
import { indexCompanies, searchCompanies } from "../lib/search.ts";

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
