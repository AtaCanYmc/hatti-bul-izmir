import { createHash } from "node:crypto";

/**
 * Parses a single RFC-4180 CSV line supporting quoted delimiters and escaped "" quotes.
 * All cell values are returned as trimmed strings so IDs and numeric-prefixed names are never corrupted.
 */
export function parseGtfsCsvLine(rawLine: string, delimiter = ","): string[] {
  const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  let wasQuoted = false;
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      current += ch;
      i += 1;
      continue;
    }

    if (ch === '"' && current.trim() === "" && !wasQuoted) {
      inQuotes = true;
      wasQuoted = true;
      current = "";
      i += 1;
      continue;
    }

    if (ch === delimiter) {
      cells.push(current.trim());
      current = "";
      wasQuoted = false;
      i += 1;
      continue;
    }

    current += ch;
    i += 1;
  }

  cells.push(current.trim());
  return cells;
}

/**
 * Parses a GTFS CSV text file into string-keyed records.
 * Strips UTF-8 BOM, handles CRLF, ignores blank lines, and guards against prototype pollution.
 */
export function parseGtfsCsv(csv: string, delimiter = ","): Record<string, string>[] {
  const normalized = csv.startsWith("\uFEFF") ? csv.slice(1) : csv;
  const lines = normalized.split(/\r?\n/);

  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.trim() !== "") {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) {
    return [];
  }

  const headers = parseGtfsCsvLine(lines[headerIdx]!, delimiter);
  const rows: Record<string, string>[] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.trim() === "") {
      continue;
    }
    const cells = parseGtfsCsvLine(line, delimiter);
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      const key = headers[j];
      if (!key || key === "__proto__" || key === "constructor" || key === "prototype") {
        continue;
      }
      row[key] = cells[j] ?? "";
    }
    rows.push(row);
  }

  return rows;
}

/**
 * Converts a GTFS HH:mm:ss timestamp (including >=24:00:00 post-midnight trips) to total seconds.
 */
export function parseGtfsTimeToSeconds(time: string): number | null {
  const match = /^(\d{2,3}):([0-5]\d):([0-5]\d)$/.exec(time.trim());
  if (!match) {
    return null;
  }
  const h = Number(match[1]);
  const m = Number(match[2]);
  const s = Number(match[3]);
  return h * 3600 + m * 60 + s;
}

/**
 * Normalizes Turkish station names for cross-source matching when upstream IDs do not align.
 */
export function normalizeTurkishStationName(name: string): string {
  return name
    .toLocaleUpperCase("tr-TR")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9ÇĞİÖŞÜ]/g, "");
}

export function sha256Hex(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}
