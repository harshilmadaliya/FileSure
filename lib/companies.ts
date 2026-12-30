export type Company = {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: number;
};

export function readCompanies(csv: string): Company[] {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const columns = header.split(",");
  return lines.map((line, index) => {
    // The registry has one record per line. Keep commas inside quoted fields.
    const fields = Array.from(line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g),
      ([, field]) => field.replace(/^"|"$/g, "").replace(/""/g, '"'));
    if (fields.length !== columns.length) throw new Error("Invalid CSV row " + (index + 2));
    const row = Object.fromEntries(columns.map((column, i) => [column, fields[i]]));
    return { ...row, paid_up_capital_inr: Number(row.paid_up_capital_inr) } as Company;
  });
}
