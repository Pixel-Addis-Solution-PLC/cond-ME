import { parse } from "papaparse";
import * as XLSX from "xlsx";

/** Download template: use this header row (column order may vary). */
export const ATTENDANCE_TEMPLATE_HEADER_ROW = [
  "Name",
  "Gender",
  "Age",
  "Organization",
  "DisabilityStatus",
  "Responsibility",
  "Email",
  "Phone",
  "Remark",
] as const;

type AttendanceImportField =
  | "name"
  | "gender"
  | "age"
  | "organization"
  | "disabilityStatus"
  | "responsibility"
  | "email"
  | "phone"
  | "remark"
  | "signature";

type AttendanceColumnIndex = { name: number } & Partial<Record<AttendanceImportField, number>>;

export type ParsedAttendanceRow = {
  name: string;
  gender?: string;
  age?: number;
  organization?: string;
  disabilityStatus?: string;
  responsibility?: string;
  email?: string;
  phone?: string;
  signature?: string;
  remark?: string;
};

export type ParseAttendanceCsvResult =
  | { ok: true; rows: ParsedAttendanceRow[] }
  | { ok: false; reason: "empty" | "no_header" | "no_data_rows"; message: string };

function stripBom(s: string) {
  return s.replace(/^\uFEFF/, "").trim();
}

function normalizeAttendanceHeaderCell(raw: string): AttendanceImportField | null {
  const k = stripBom(raw).toLowerCase().replace(/[\s_-]/g, "");
  const map: Record<string, AttendanceImportField> = {
    name: "name",
    participantname: "name",
    fullname: "name",
    gender: "gender",
    sex: "gender",
    age: "age",
    organization: "organization",
    org: "organization",
    partner: "organization",
    disabilitystatus: "disabilityStatus",
    disability: "disabilityStatus",
    disabilitysta: "disabilityStatus",
    responsibility: "responsibility",
    role: "responsibility",
    responsibili: "responsibility",
    email: "email",
    phone: "phone",
    mobile: "phone",
    contactnumber: "phone",
    tel: "phone",
    remark: "remark",
    notes: "remark",
    signature: "signature",
  };
  return map[k] ?? null;
}

function buildAttendanceColumnIndexFromCells(cells: string[]): AttendanceColumnIndex | null {
  const idx: Partial<Record<AttendanceImportField, number>> = {};
  cells.forEach((cell, i) => {
    const field = normalizeAttendanceHeaderCell(cell);
    if (field !== null && idx[field] === undefined) idx[field] = i;
  });
  if (idx.name === undefined) return null;
  return { ...(idx as Record<AttendanceImportField, number>), name: idx.name };
}

function optionalTrimmed(s: string): string | undefined {
  const t = s.trim();
  return t === "" ? undefined : t;
}

function parseAgeCell(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function normalizeImportedCsvCell(raw: string): string {
  let s = stripBom(raw).trim();
  if (s.startsWith("'")) s = s.slice(1).trim();
  return s;
}

function pickAttendanceCell(cells: string[], col: AttendanceColumnIndex, field: AttendanceImportField): string {
  const i = col[field];
  if (i === undefined) return "";
  return normalizeImportedCsvCell(cells[i] ?? "");
}

function coerceMatrix(data: unknown): string[][] {
  if (!Array.isArray(data)) return [];
  return data.map((row) => {
    if (Array.isArray(row)) return row.map((c) => (c == null ? "" : String(c)));
    return row == null || row === "" ? [] : [String(row)];
  });
}

function mapMatrixToParticipants(
  matrix: string[][],
  headerIdx: number,
  col: AttendanceColumnIndex
): ParsedAttendanceRow[] {
  const rows: ParsedAttendanceRow[] = [];
  for (const cells of matrix.slice(headerIdx + 1)) {
    if (!cells.some((c) => c.trim() !== "")) continue;
    const name = pickAttendanceCell(cells, col, "name").trim();
    if (!name) continue;
    rows.push({
      name,
      gender: optionalTrimmed(pickAttendanceCell(cells, col, "gender")),
      age: parseAgeCell(pickAttendanceCell(cells, col, "age")),
      organization: optionalTrimmed(pickAttendanceCell(cells, col, "organization")),
      disabilityStatus: optionalTrimmed(pickAttendanceCell(cells, col, "disabilityStatus")),
      responsibility: optionalTrimmed(pickAttendanceCell(cells, col, "responsibility")),
      email: optionalTrimmed(pickAttendanceCell(cells, col, "email")),
      phone: optionalTrimmed(pickAttendanceCell(cells, col, "phone")),
      signature: optionalTrimmed(pickAttendanceCell(cells, col, "signature")),
      remark: optionalTrimmed(pickAttendanceCell(cells, col, "remark")),
    });
  }
  return rows;
}

function tryParseMatrix(matrix: string[][]): ParsedAttendanceRow[] | null {
  const headerIdx = matrix.findIndex((row) => buildAttendanceColumnIndexFromCells(row) !== null);
  if (headerIdx < 0) return null;
  const col = buildAttendanceColumnIndexFromCells(matrix[headerIdx]!);
  if (!col) return null;
  return mapMatrixToParticipants(matrix, headerIdx, col);
}

/**
 * Try one delimiter with Papa Parse. Returns null if no recognizable header row.
 */
function tryDelimiter(raw: string, delimiter: string): ParsedAttendanceRow[] | null {
  const res = parse<string[]>(raw, {
    delimiter,
    header: false,
    skipEmptyLines: "greedy",
    dynamicTyping: false,
  });
  const matrix = coerceMatrix(res.data);
  return tryParseMatrix(matrix);
}

function rowsToResult(rows: ParsedAttendanceRow[] | null): ParseAttendanceCsvResult {
  if (rows === null) {
    return {
      ok: false,
      reason: "no_header",
      message: `Could not find a header row with a Name column. Use: ${ATTENDANCE_TEMPLATE_HEADER_ROW.join(", ")}.`,
    };
  }
  if (rows.length === 0) {
    return {
      ok: false,
      reason: "no_data_rows",
      message: "No data rows with a Name value were found below the header row.",
    };
  }
  return { ok: true, rows };
}

/**
 * Parse CSV with Papa Parse. Tries comma, semicolon, tab, then auto-detect delimiter.
 * Chooses the parse that yields the most participant rows (not raw line count), so a wrong
 * delimiter cannot beat a correct one just because it split the file into more lines.
 */
export function parseAttendanceCsvText(text: string): ParseAttendanceCsvResult {
  const raw = text.replace(/^\uFEFF/, "");
  if (!raw.trim()) {
    return { ok: false, reason: "empty", message: "The file is empty." };
  }

  /** Comma first (most exports); empty string = Papa auto-detect (last resort). */
  const delimiters: string[] = [",", ";", "\t", ""];

  let bestRows: ParsedAttendanceRow[] | null = null;
  let foundAnyHeader = false;

  for (const delimiter of delimiters) {
    const rows = tryDelimiter(raw, delimiter);
    if (rows === null) continue;
    foundAnyHeader = true;
    if (!bestRows || rows.length > bestRows.length) {
      bestRows = rows;
    }
  }

  if (!foundAnyHeader) {
    return rowsToResult(null);
  }

  return rowsToResult(bestRows);
}

/** First worksheet of an .xlsx / .xls file → same row model as CSV import. */
export function parseAttendanceExcelBuffer(buf: ArrayBuffer): ParseAttendanceCsvResult {
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buf, { type: "array" });
  } catch {
    return { ok: false, reason: "empty", message: "Could not read that Excel file." };
  }
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    return { ok: false, reason: "empty", message: "Workbook has no sheets." };
  }
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    return { ok: false, reason: "empty", message: "Workbook has no sheets." };
  }
  const raw = XLSX.utils.sheet_to_json<(string | number | boolean | null | undefined)[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });
  const matrix = raw.map((row) =>
    (Array.isArray(row) ? row : []).map((c) => (c == null ? "" : String(c)))
  );
  if (!matrix.length || !matrix.some((r) => r.some((c) => c.trim() !== ""))) {
    return { ok: false, reason: "empty", message: "The sheet is empty." };
  }
  return rowsToResult(tryParseMatrix(matrix));
}

/** Download a starter .xlsx (opens directly in Excel; same columns as the CSV template). */
export function downloadAttendanceExcelTemplate(): void {
  const aoa: (string | number)[][] = [
    [...ATTENDANCE_TEMPLATE_HEADER_ROW],
    ["John Doe", "Male", 30, "Partner Org", "None", "Trainee", "john@example.com", "'+1234567890", ""],
    ["Jane Smith", "Female", 28, "Partner Org", "None", "Trainee", "jane@example.com", "'+1987654321", ""],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Attendance");
  XLSX.writeFile(wb, "attendance_template.xlsx");
}
