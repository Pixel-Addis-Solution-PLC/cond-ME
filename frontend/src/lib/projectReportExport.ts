import * as XLSX from "xlsx";
import api from "./api";

export type AggregateReportStats = {
  gender: Record<string, number>;
  age: Record<string, number>;
  disability?: Record<string, number>;
  total?: number;
};

export type ProjectReportActivity = {
  id: string;
  code?: string;
  title: string;
  unit?: string;
  targetValue?: number;
  actualValue?: number;
  metadata?: Record<string, unknown>;
};

export type ProjectReportRow = {
  no: number;
  code: string;
  description: string;
  unit: string;
  target: number;
  actual: number;
  variance: number;
  percentage: number;
  male: number;
  female: number;
  ageUnder30: number;
  age30Plus: number;
  pwd: number;
};

function num(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function pwdCount(disability?: Record<string, number>): number {
  if (!disability) return 0;
  return Object.entries(disability).reduce(
    (sum, [name, value]) => (name === "None" ? sum : sum + num(value)),
    0,
  );
}

export function buildProjectReportRows(
  activities: ProjectReportActivity[],
  statsByActivityId: Map<string, AggregateReportStats>,
): ProjectReportRow[] {
  return activities.map((act, index) => {
    const target = num(act.targetValue);
    const actual = num(act.actualValue);
    const variance = actual - target;
    const percentage =
      target > 0 ? Math.round((actual / target) * 100) : num(act.metadata?.rate);

    const stats = statsByActivityId.get(act.id);
    const male = stats?.gender?.Male ?? stats?.gender?.male ?? 0;
    const female = stats?.gender?.Female ?? stats?.gender?.female ?? 0;
    const ageUnder30 = stats?.age?.["Under 30"] ?? stats?.age?.["<30"] ?? 0;
    const age30Plus =
      stats?.age?.["30 and Above"] ?? stats?.age?.[">30"] ?? stats?.age?.["30+"] ?? 0;

    return {
      no: index + 1,
      code: act.code ?? "",
      description: act.title ?? "",
      unit: act.unit ?? "",
      target,
      actual,
      variance,
      percentage,
      male: num(male),
      female: num(female),
      ageUnder30: num(ageUnder30),
      age30Plus: num(age30Plus),
      pwd: pwdCount(stats?.disability),
    };
  });
}

/** Build workbook matching the Cond M&E project report Excel layout. */
export function buildProjectReportWorkbook(
  projectTitle: string,
  rows: ProjectReportRow[],
): XLSX.WorkBook {
  const colCount = 13;
  const aoa: (string | number)[][] = [];

  // Row 2 (Excel): project title across B–M
  const titleRow: (string | number)[] = ["", projectTitle];
  while (titleRow.length < colCount) titleRow.push("");
  aoa.push(titleRow);

  // Row 3–4: two-line header (labels match client template)
  aoa.push([
    "No",
    "Activity Code",
    "Activity Descrpition",
    "Unit of Measurent",
    "Target/Baslanie",
    "Perfamamce a/Actual",
    "Variance",
    "Perancetage",
    "Sex",
    "",
    "Age",
    "",
    "Disability",
  ]);
  aoa.push(["", "", "", "", "", "", "", "", "M", "F", "<30", ">30", "PWD"]);

  for (const r of rows) {
    aoa.push([
      r.no,
      r.code,
      r.description,
      r.unit,
      r.target,
      r.actual,
      r.variance,
      r.percentage,
      r.male,
      r.female,
      r.ageUnder30,
      r.age30Plus,
      r.pwd,
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  ws["!merges"] = [
    { s: { r: 0, c: 1 }, e: { r: 0, c: colCount - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 2, c: 0 } },
    { s: { r: 1, c: 1 }, e: { r: 2, c: 1 } },
    { s: { r: 1, c: 2 }, e: { r: 2, c: 2 } },
    { s: { r: 1, c: 3 }, e: { r: 2, c: 3 } },
    { s: { r: 1, c: 4 }, e: { r: 2, c: 4 } },
    { s: { r: 1, c: 5 }, e: { r: 2, c: 5 } },
    { s: { r: 1, c: 6 }, e: { r: 2, c: 6 } },
    { s: { r: 1, c: 7 }, e: { r: 2, c: 7 } },
    { s: { r: 1, c: 8 }, e: { r: 1, c: 9 } },
    { s: { r: 1, c: 10 }, e: { r: 1, c: 11 } },
    { s: { r: 1, c: 12 }, e: { r: 2, c: 12 } },
  ];

  ws["!cols"] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 36 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
    { wch: 12 },
    { wch: 6 },
    { wch: 6 },
    { wch: 6 },
    { wch: 6 },
    { wch: 8 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Project Report");
  return wb;
}

export async function exportProjectReportExcel(
  projectId: string,
  projectTitle: string,
  activities: ProjectReportActivity[],
): Promise<void> {
  const statsEntries = await Promise.all(
    activities.map(async (act) => {
      try {
        const stats = await fetchActivityStats(projectId, act.id);
        return [act.id, stats] as const;
      } catch (err) {
        console.error(`Failed to fetch stats for activity ${act.id}:`, err);
        return [act.id, { gender: {}, age: {}, disability: {} }] as const;
      }
    }),
  );
  const statsByActivityId = new Map<string, AggregateReportStats>(statsEntries);
  const rows = buildProjectReportRows(activities, statsByActivityId);
  const wb = buildProjectReportWorkbook(projectTitle, rows);
  const safeName = projectTitle.replace(/[^\w\-]+/g, "_").slice(0, 60);
  const date = new Date().toISOString().split("T")[0];
  XLSX.writeFile(wb, `project_report_${safeName}_${date}.xlsx`);
}

async function fetchActivityStats(
  projectId: string,
  nodeId: string,
): Promise<AggregateReportStats> {
  const { data } = await api.get<AggregateReportStats>("/attendance/reports", {
    params: { projectId, nodeId, _: Date.now() },
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });
  return data;
}
