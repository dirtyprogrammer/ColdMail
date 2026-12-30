import type { Lead, LeadStatus } from "./types";
import { createId, isValidEmail } from "./utils";

const ALLOWED_STATUSES: Set<LeadStatus> = new Set([
  "new",
  "contacted",
  "replied",
  "qualified",
  "unsubscribed",
  "bounced",
]);

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) on CSV export.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function leadsToCsv(leads: Lead[]): string {
  const headers = [
    "name",
    "email",
    "company",
    "jobTitle",
    "phone",
    "website",
    "status",
    "tags",
    "notes",
    "createdAt",
  ];
  const rows = leads.map((lead) =>
    [
      lead.name,
      lead.email,
      lead.company,
      lead.jobTitle || "",
      lead.phone || "",
      lead.website || "",
      lead.status || "new",
      (lead.tags || []).join("; "),
      lead.notes || "",
      lead.createdAt || "",
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\r\n");
}

export function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  const text = input.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentCell.trim());
      currentCell = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.length > 0));
}

export interface CsvImportResult {
  leads: Lead[];
  duplicates: number;
  invalidRows: number;
  errors: string[];
}

export function parseLeadsCsv(
  csvText: string,
  existingEmails: Set<string>
): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      leads: [],
      duplicates: 0,
      invalidRows: 0,
      errors: ["CSV must include a header row and at least one lead row."],
    };
  }

  const headers = rows[0].map((h) => h.toLowerCase().replace(/[\s_-]+/g, ""));
  const findCol = (...candidates: string[]) =>
    headers.findIndex((h) => candidates.includes(h));

  const nameIdx = findCol("name", "fullname", "contactname");
  const emailIdx = findCol("email", "emailaddress", "workemail");
  const companyIdx = findCol("company", "companyname", "organization");
  const titleIdx = findCol("jobtitle", "title", "role", "position");
  const phoneIdx = findCol("phone", "phonenumber", "mobile");
  const websiteIdx = findCol("website", "url", "domain");
  const statusIdx = findCol("status", "leadstatus");
  const tagsIdx = findCol("tags", "tag", "labels");
  const notesIdx = findCol("notes", "note", "context");

  if (nameIdx === -1 || emailIdx === -1) {
    return {
      leads: [],
      duplicates: 0,
      invalidRows: rows.length - 1,
      errors: ["CSV header must include at least 'name' and 'email' columns."],
    };
  }

  const seen = new Set(Array.from(existingEmails, (e) => e.toLowerCase().trim()));
  const leads: Lead[] = [];
  const errors: string[] = [];
  let duplicates = 0;
  let invalidRows = 0;
  const now = new Date().toISOString();

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const name = (row[nameIdx] || "").trim();
    const email = (row[emailIdx] || "").trim().toLowerCase();
    const company =
      companyIdx >= 0 ? (row[companyIdx] || "").trim() || "Unknown" : "Unknown";

    if (!name || !isValidEmail(email)) {
      invalidRows += 1;
      if (errors.length < 5) {
        errors.push(`Row ${i + 1}: invalid name or email address.`);
      }
      continue;
    }

    if (seen.has(email)) {
      duplicates += 1;
      continue;
    }

    seen.add(email);

    const rawStatus =
      statusIdx >= 0 ? (row[statusIdx] || "").toLowerCase().trim() : "new";
    const status: LeadStatus = ALLOWED_STATUSES.has(rawStatus as LeadStatus)
      ? (rawStatus as LeadStatus)
      : "new";

    const tagsRaw = tagsIdx >= 0 ? row[tagsIdx] || "" : "";
    const tags = tagsRaw
      .split(/[;|]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    leads.push({
      id: createId(),
      name,
      email,
      company,
      jobTitle: titleIdx >= 0 ? row[titleIdx] || undefined : undefined,
      phone: phoneIdx >= 0 ? row[phoneIdx] || undefined : undefined,
      website: websiteIdx >= 0 ? row[websiteIdx] || undefined : undefined,
      status,
      tags,
      notes: notesIdx >= 0 ? row[notesIdx] || undefined : undefined,
      createdAt: now,
      updatedAt: now,
    });
  }

  return { leads, duplicates, invalidRows, errors };
}
