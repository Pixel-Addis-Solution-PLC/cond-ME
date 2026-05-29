import * as XLSX from "xlsx";

type Disaggregation = { type: string; category: string; value: number };

/** Disability columns exported — matches activity Results breakdown. */
export const DISABILITY_EXPORT_COLUMNS = [
  { key: "Visual", label: "Visual" },
  { key: "Mental", label: "Mental" },
  { key: "Physical", label: "Physical" },
  { key: "Hearing", label: "Hearing" },
  { key: "Speech/Other", label: "Speech/Other" },
  { key: "None", label: "None" },
] as const;

export type AggregateReportStats = {
  gender: Record<string, number>;
  age: Record<string, number>;
  disability?: Record<string, number>;
};

export type ProjectReportActivity = {
  id: string;
  code?: string;
  title: string;
  unit?: string;
  targetValue?: number;
  actualValue?: number;
  metadata?: Record<string, unknown>;
  disaggregations?: Disaggregation[];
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
  disabilityVisual: number;
  disabilityMental: number;
  disabilityPhysical: number;
  disabilityHearing: number;
  disabilitySpeechOther: number;
  disabilityNone: number;
};

function num(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function normalizeDisabilityKey(cat: string): string | null {
  const cl = cat.trim().toLowerCase();
  if (cl.startsWith("none")) return "None";
  if (cl === "visual") return "Visual";
  if (cl === "mental") return "Mental";
  if (cl === "physical") return "Physical";
  if (cl === "hearing") return "Hearing";
  if (cl === "speech/other" || cl.startsWith("speech")) return "Speech/Other";
  return null;
}

/** Aggregate saved breakdown rows only — same source as the activity Results tab. */
export function statsFromDisaggregations(
  disaggregations?: Disaggregation[],
): AggregateReportStats {
  const stats: AggregateReportStats = {
    gender: { Male: 0, Female: 0 },
    age: { "Under 30": 0, "30 and Above": 0 },
    disability: { None: 0, Visual: 0, Mental: 0, Physical: 0, Hearing: 0, "Speech/Other": 0 },
  };

  for (const d of disaggregations ?? []) {
    const val = num(d.value);
    const type = d.type?.toUpperCase();
    const cat = d.category ?? "";
    const catLower = cat.toLowerCase();

    if (type === "GENDER") {
      const cu = cat.toUpperCase();
      if (cu === "MALE" || cu === "M") stats.gender.Male += val;
      else if (cu === "FEMALE" || cu === "F") stats.gender.Female += val;
    } else if (type === "AGE") {
      if (catLower.includes("under") || cat === "<30") stats.age["Under 30"] += val;
      else if (catLower.includes("above") || cat === ">30" || cat === "30+") stats.age["30 and Above"] += val;
    } else if (type === "DISABILITY") {
      const disCat = normalizeDisabilityKey(cat);
      if (disCat && disCat in (stats.disability as Record<string, number>)) {
        (stats.disability as Record<string, number>)[disCat] += val;
      }
    }
  }

  return stats;
}

function disabilityValues(stats?: AggregateReportStats) {
  const d = stats?.disability ?? {};
  return {
    disabilityVisual: num(d.Visual),
    disabilityMental: num(d.Mental),
    disabilityPhysical: num(d.Physical),
    disabilityHearing: num(d.Hearing),
    disabilitySpeechOther: num(d["Speech/Other"]),
    disabilityNone: num(d.None),
  };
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

    return {
      no: index + 1,
      code: act.code ?? "",
      description: act.title ?? "",
      unit: act.unit ?? "",
      target,
      actual,
      variance,
      percentage,
      male: num(stats?.gender?.Male),
      female: num(stats?.gender?.Female),
      ageUnder30: num(stats?.age?.["Under 30"]),
      age30Plus: num(stats?.age?.["30 and Above"]),
      ...disabilityValues(stats),
    };
  });
}

/** Build workbook matching the Cond M&E project report Excel layout. */
export function buildProjectReportWorkbook(
  projectTitle: string,
  rows: ProjectReportRow[],
): XLSX.WorkBook {
  const disabilityStartCol = 12;
  const colCount = disabilityStartCol + DISABILITY_EXPORT_COLUMNS.length;
  const aoa: (string | number)[][] = [];

  const titleRow: (string | number)[] = ["", projectTitle];
  while (titleRow.length < colCount) titleRow.push("");
  aoa.push(titleRow);

  const headerRow1: (string | number)[] = [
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
  ];
  while (headerRow1.length < colCount) headerRow1.push("");
  aoa.push(headerRow1);

  const headerRow2: (string | number)[] = [
    "", "", "", "", "", "", "", "",
    "M", "F", "<30", ">30",
    ...DISABILITY_EXPORT_COLUMNS.map((c) => c.label),
  ];
  aoa.push(headerRow2);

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
      r.disabilityVisual,
      r.disabilityMental,
      r.disabilityPhysical,
      r.disabilityHearing,
      r.disabilitySpeechOther,
      r.disabilityNone,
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
    { s: { r: 1, c: disabilityStartCol }, e: { r: 1, c: colCount - 1 } },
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
    { wch: 8 },
    { wch: 9 },
    { wch: 8 },
    { wch: 12 },
    { wch: 8 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Project Report");
  return wb;
}

/** Build Excel from activities already loaded with saved disaggregations (one tree fetch). */
export function exportProjectReportExcel(
  projectTitle: string,
  activities: ProjectReportActivity[],
): void {
  const statsByActivityId = new Map<string, AggregateReportStats>(
    activities.map((act) => [act.id, statsFromDisaggregations(act.disaggregations)] as const),
  );
  const rows = buildProjectReportRows(activities, statsByActivityId);
  const wb = buildProjectReportWorkbook(projectTitle, rows);
  const safeName = projectTitle.replace(/[^\w\-]+/g, "_").slice(0, 60);
  const date = new Date().toISOString().split("T")[0];
  XLSX.writeFile(wb, `project_report_${safeName}_${date}.xlsx`);
}
