import type {
  Project,
  LogframeElement,
  Indicator,
  IndicatorTarget,
  IndicatorResult,
} from "../types";

// ----------------------------------------------------------------
// Mock Users
// ----------------------------------------------------------------
export const MOCK_USERS = [
  { id: "u1", name: "Wondwosen Gizachew", email: "w.gizachew@org.et", role: "Project Manager", avatar: undefined },
  { id: "u2", name: "Aisha Musa", email: "a.musa@org.et", role: "M&E Officer", avatar: undefined },
  { id: "u3", name: "Dawit Tesfaye", email: "d.tesfaye@org.et", role: "Field Coordinator", avatar: undefined },
];

// ----------------------------------------------------------------
// Mock Projects
// ----------------------------------------------------------------
export const MOCK_PROJECTS: Project[] = [
  {
    id: "proj-001",
    code: "ETH-2024-001",
    title: "Integrated Rural Development Program",
    description: "A comprehensive program targeting food security, WASH, and livelihood improvements in rural Ethiopia.",
    startDate: "2024-01-01",
    endDate: "2026-12-31",
    status: "Active",
    budget: 4500000,
    sectors: ["Agriculture", "WASH", "Livelihoods"],
    donors: ["USAID", "World Bank"],
    implementingPartners: ["Care Ethiopia", "WFP"],
    progress: 62,
    indicatorCount: 24,
    activityCount: 48,
    createdAt: "2024-01-15T09:00:00Z",
  },
  {
    id: "proj-002",
    code: "ETH-2024-002",
    title: "Girls' Education & Empowerment Initiative",
    description: "Improving access to quality education for girls in underserved communities through school infrastructure and community engagement.",
    startDate: "2024-03-01",
    endDate: "2027-02-28",
    status: "Active",
    budget: 2800000,
    sectors: ["Education", "Gender"],
    donors: ["UNICEF", "EU"],
    implementingPartners: ["Ministry of Education"],
    progress: 41,
    indicatorCount: 18,
    activityCount: 32,
    createdAt: "2024-03-10T09:00:00Z",
  },
  {
    id: "proj-003",
    code: "ETH-2023-003",
    title: "Health Systems Strengthening Project",
    description: "Strengthening primary health care systems and improving maternal and child health outcomes.",
    startDate: "2023-06-01",
    endDate: "2026-05-31",
    status: "Active",
    budget: 6200000,
    sectors: ["Health"],
    donors: ["GAVI", "Global Fund"],
    implementingPartners: ["Ministry of Health", "WHO"],
    progress: 78,
    indicatorCount: 31,
    activityCount: 60,
    createdAt: "2023-06-01T09:00:00Z",
  },
  {
    id: "proj-004",
    code: "ETH-2025-004",
    title: "Climate Resilience & Adaptation Program",
    description: "Building community resilience to climate change through sustainable agriculture and DRR.",
    startDate: "2025-01-01",
    endDate: "2028-12-31",
    status: "In Design",
    budget: 3100000,
    sectors: ["Environment", "Agriculture"],
    donors: ["GCF"],
    implementingPartners: ["UNDP"],
    progress: 12,
    indicatorCount: 0,
    activityCount: 0,
    createdAt: "2025-01-20T09:00:00Z",
  },
];

// ----------------------------------------------------------------
// Mock Indicators
// ----------------------------------------------------------------
const makeTargets = (indicatorId: string): IndicatorTarget[] => [
  { id: `${indicatorId}-t1`, indicatorId, targetValue: 500, targetDate: "2024-12-31" },
  { id: `${indicatorId}-t2`, indicatorId, targetValue: 1200, targetDate: "2025-12-31" },
  { id: `${indicatorId}-t3`, indicatorId, targetValue: 2000, targetDate: "2026-12-31" },
];

const makeResults = (indicatorId: string): IndicatorResult[] => [
  {
    id: `${indicatorId}-r1`,
    indicatorId,
    periodLabel: "2024 Q3",
    actualValue: 127,
    notes: "Data collected from field survey",
    status: "Approved",
    createdAt: "2024-10-05T09:00:00Z",
  },
  {
    id: `${indicatorId}-r2`,
    indicatorId,
    periodLabel: "2024 Q4",
    actualValue: 215,
    notes: "End of year data",
    status: "Approved",
    createdAt: "2025-01-10T09:00:00Z",
  },
  {
    id: `${indicatorId}-r3`,
    indicatorId,
    periodLabel: "2025 Q1",
    actualValue: 189,
    notes: "",
    status: "Approved",
    createdAt: "2025-04-08T09:00:00Z",
  },
  {
    id: `${indicatorId}-r4`,
    indicatorId,
    periodLabel: "2025 Q2",
    actualValue: 203,
    notes: "Strong performance driven by community outreach",
    status: "Approved",
    createdAt: "2025-07-10T09:00:00Z",
  },
  {
    id: `${indicatorId}-r5`,
    indicatorId,
    periodLabel: "2025 Q3",
    actualValue: 231,
    status: "Pending",
    createdAt: "2025-10-09T09:00:00Z",
  },
  {
    id: `${indicatorId}-r6`,
    indicatorId,
    periodLabel: "2026 Q2",
    actualValue: undefined,
    status: "Pending",
    createdAt: "2026-04-05T09:00:00Z",
  },
];

const makeIndicator = (
  id: string,
  elementId: string,
  name: string,
  unit: "Number" | "Percentage" | "Currency" = "Number"
): Indicator => ({
  id,
  elementId,
  name,
  description: `Measures ${name.toLowerCase()}`,
  indicatorType: "Quantitative",
  dataEntryType: "Cumulative",
  relationshipType: "Dependent",
  measuringUnit: unit,
  frequency: "Quarterly",
  baselineValue: 0,
  baselineDate: "2023-12-31",
  assigneeId: "u2",
  isDisaggregated: false,
  targets: makeTargets(id),
  results: makeResults(id),
});

// ----------------------------------------------------------------
// Mock Logframe Tree — proj-001
// ----------------------------------------------------------------
export const MOCK_LOGFRAME: LogframeElement[] = [
  {
    id: "elem-goal-1",
    projectId: "proj-001",
    parentId: null,
    levelType: "Goal",
    title: "Improved food security and resilient livelihoods for rural communities in target regions",
    description: "The overarching development goal of the program aligned with national food security strategy.",
    sortOrder: 1,
    indicators: [
      makeIndicator("ind-g1-1", "elem-goal-1", "% of households with food secure status (FCS > 35)", "Percentage"),
    ],
    children: [
      {
        id: "elem-out-1",
        projectId: "proj-001",
        parentId: "elem-goal-1",
        levelType: "Outcome",
        title: "Enhanced agricultural productivity and access to markets for smallholder farmers",
        description: "Smallholder farmers adopt improved practices and connect to profitable markets.",
        sortOrder: 2,
        indicators: [
          makeIndicator("ind-o1-1", "elem-out-1", "% increase in crop yield among targeted farmers", "Percentage"),
          makeIndicator("ind-o1-2", "elem-out-1", "# of farmers accessing markets through supported cooperatives"),
        ],
        children: [
          {
            id: "elem-op-1",
            projectId: "proj-001",
            parentId: "elem-out-1",
            levelType: "Output",
            title: "Improved agricultural inputs and extension services provided to 2,000 smallholder farmers",
            description: "Provision of seeds, fertilizer, and technical training to targeted farmers.",
            sortOrder: 3,
            indicators: [
              makeIndicator("ind-op1-1", "elem-op-1", "# of farmers trained on improved agronomic practices"),
              makeIndicator("ind-op1-2", "elem-op-1", "# of farmers receiving agricultural inputs kits"),
            ],
            children: [
              {
                id: "elem-act-1",
                projectId: "proj-001",
                parentId: "elem-op-1",
                levelType: "Activity",
                title: "Conduct farmer training sessions on improved seed varieties and soil management",
                sortOrder: 4,
                indicators: [],
                children: [],
              },
              {
                id: "elem-act-2",
                projectId: "proj-001",
                parentId: "elem-op-1",
                levelType: "Activity",
                title: "Distribute certified seed and fertilizer input packages to enrolled farmers",
                sortOrder: 5,
                indicators: [],
                children: [],
              },
              {
                id: "elem-act-3",
                projectId: "proj-001",
                parentId: "elem-op-1",
                levelType: "Activity",
                title: "Establish and train 40 farmer field schools (FFS) across target kebeles",
                sortOrder: 6,
                indicators: [],
                children: [],
              },
            ],
          },
          {
            id: "elem-op-2",
            projectId: "proj-001",
            parentId: "elem-out-1",
            levelType: "Output",
            title: "Market linkages established between farmer cooperatives and urban buyers",
            description: "Connecting cooperatives to formal market channels through trade fairs and MOUs.",
            sortOrder: 7,
            indicators: [
              makeIndicator("ind-op2-1", "elem-op-2", "# of cooperatives with signed market agreements"),
              makeIndicator("ind-op2-2", "elem-op-2", "Volume of produce sold through supported market channels", "Currency"),
            ],
            children: [
              {
                id: "elem-act-4",
                projectId: "proj-001",
                parentId: "elem-op-2",
                levelType: "Activity",
                title: "Organize quarterly agricultural trade fairs in regional capitals",
                sortOrder: 8,
                indicators: [],
                children: [],
              },
              {
                id: "elem-act-5",
                projectId: "proj-001",
                parentId: "elem-op-2",
                levelType: "Activity",
                title: "Facilitate MOU signing between cooperatives and commercial buyers",
                sortOrder: 9,
                indicators: [],
                children: [],
              },
            ],
          },
        ],
      },
      {
        id: "elem-out-2",
        projectId: "proj-001",
        parentId: "elem-goal-1",
        levelType: "Outcome",
        title: "Improved WASH conditions reduce disease burden and support nutrition outcomes",
        description: "Access to safe water and sanitation contributes to improved health and wellbeing.",
        sortOrder: 10,
        indicators: [
          makeIndicator("ind-o2-1", "elem-out-2", "% of target households with access to safe drinking water", "Percentage"),
          makeIndicator("ind-o2-2", "elem-out-2", "% reduction in diarrheal disease cases in target communities", "Percentage"),
        ],
        children: [
          {
            id: "elem-op-3",
            projectId: "proj-001",
            parentId: "elem-out-2",
            levelType: "Output",
            title: "Water supply infrastructure constructed or rehabilitated in 15 communities",
            sortOrder: 11,
            indicators: [
              makeIndicator("ind-op3-1", "elem-op-3", "# of functional water points constructed or rehabilitated"),
              makeIndicator("ind-op3-2", "elem-op-3", "# of people with access to improved water sources"),
            ],
            children: [
              {
                id: "elem-act-6",
                projectId: "proj-001",
                parentId: "elem-op-3",
                levelType: "Activity",
                title: "Conduct water source assessments and site selection in target communities",
                sortOrder: 12,
                indicators: [],
                children: [],
              },
              {
                id: "elem-act-7",
                projectId: "proj-001",
                parentId: "elem-op-3",
                levelType: "Activity",
                title: "Construct boreholes and protected springs with hand pump installation",
                sortOrder: 13,
                indicators: [],
                children: [],
              },
            ],
          },
          {
            id: "elem-op-4",
            projectId: "proj-001",
            parentId: "elem-out-2",
            levelType: "Output",
            title: "Community hygiene promotion training conducted for 5,000 households",
            sortOrder: 14,
            indicators: [
              makeIndicator("ind-op4-1", "elem-op-4", "# of households trained on WASH and hygiene practices"),
            ],
            children: [
              {
                id: "elem-act-8",
                projectId: "proj-001",
                parentId: "elem-op-4",
                levelType: "Activity",
                title: "Train community health workers as hygiene promoters",
                sortOrder: 15,
                indicators: [],
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
];

// ----------------------------------------------------------------
// Periods used in Data Entry
// ----------------------------------------------------------------
export const PERIODS = [
  "2024 Q3",
  "2024 Q4",
  "2025 Q1",
  "2025 Q2",
  "2025 Q3",
  "2025 Q4",
  "2026 Q1",
  "2026 Q2",
];

export const CURRENT_PERIOD = "2026 Q2";

// ----------------------------------------------------------------
// Flatten logframe for data entry matrix
// ----------------------------------------------------------------
export function flattenLogframe(elements: LogframeElement[]): LogframeElement[] {
  const flat: LogframeElement[] = [];
  function traverse(el: LogframeElement) {
    flat.push(el);
    el.children.forEach(traverse);
  }
  elements.forEach(traverse);
  return flat;
}

export function getAllIndicators(elements: LogframeElement[]): { indicator: Indicator; element: LogframeElement }[] {
  const result: { indicator: Indicator; element: LogframeElement }[] = [];
  function traverse(el: LogframeElement) {
    el.indicators.forEach((ind) => result.push({ indicator: ind, element: el }));
    el.children.forEach(traverse);
  }
  elements.forEach(traverse);
  return result;
}

export function computeCumulative(results: IndicatorResult[], upToPeriod: string): number {
  const idx = PERIODS.indexOf(upToPeriod);
  return results
    .filter((r) => PERIODS.indexOf(r.periodLabel) <= idx)
    .reduce((sum, r) => sum + (r.actualValue ?? 0), 0);
}

export function computeFinalTarget(targets: IndicatorTarget[]): number {
  return targets.reduce((max, t) => Math.max(max, t.targetValue), 0);
}

export function computeAchievementRate(cumulative: number, finalTarget: number): number {
  if (finalTarget === 0) return 0;
  return Math.round((cumulative / finalTarget) * 100);
}
