import { readFile } from "node:fs/promises";
import path from "node:path";
import { readCompanies } from "../lib/companies";
import Directory from "./directory";

export default async function Home() {
  const csv = await readFile(path.join(process.cwd(), "companies.csv"), "utf8");
  return <Directory companies={readCompanies(csv)} />;
}
