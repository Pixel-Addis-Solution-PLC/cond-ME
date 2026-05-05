import "reflect-metadata";
import { DataSource } from "typeorm";
import * as dotenv from "dotenv";
import { Project } from "./entities/Project";
import { LogframeNode, LogframeNodeType } from "./entities/LogframeNode";
import { Indicator, IndicatorDataType, IndicatorDirection } from "./entities/Indicator";
import { IndicatorResult } from "./entities/IndicatorResult";

dotenv.config();

const SeedDataSource = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306"),
  username: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "logalto_db",
  synchronize: false,
  logging: false,
  entities: [Project, LogframeNode, Indicator, IndicatorResult],
});

async function seedProjects() {
  await SeedDataSource.initialize();
  console.log("✔ Connected to database (synchronize: false)\n");

  const projectRepo = SeedDataSource.getRepository(Project);
  const nodeRepo = SeedDataSource.getRepository(LogframeNode);
  const indicatorRepo = SeedDataSource.getRepository(Indicator);
  const resultRepo = SeedDataSource.getRepository(IndicatorResult);

  // Define Sample Projects Data
  const sampleProjects = [
    {
      code: "AGRI-2026",
      title: "Climate-Resilient Agriculture Initiative",
      description: "Enhancing food security through climate-smart agricultural practices.",
      startDate: "2024-01-01",
      endDate: "2026-12-31",
      budget: 1500000,
      status: "Active",
      logframe: {
        goal: {
          code: "G1", title: "Improve long-term food security and climate resilience.",
          indicators: [
            { name: "Percentage of households with year-round food security", type: IndicatorDataType.PERCENTAGE, baseline: 30, target: 80, results: [35, 45, 55] }
          ],
          outcomes: [
            {
              code: "OC1", title: "Increased crop yields using climate-smart practices.",
              indicators: [
                { name: "Average yield per hectare (tons)", type: IndicatorDataType.NUMBER, baseline: 1.5, target: 4.5, results: [1.8, 2.5, 3.2] }
              ],
              outputs: [
                {
                  code: "OP1.1", title: "Farmers trained on drought-resistant seeds.",
                  indicators: [
                    { name: "Number of farmers trained", type: IndicatorDataType.NUMBER, baseline: 0, target: 1000, results: [200, 500, 850] }
                  ],
                  activities: [
                    { code: "A1.1.1", title: "Conduct seed distribution workshops." },
                    { code: "A1.1.2", title: "Establish demonstration plots." }
                  ]
                }
              ]
            }
          ]
        }
      }
    },
    {
      code: "WASH-2025",
      title: "Clean Water and Sanitation Project",
      description: "Providing sustainable clean water access and hygiene education.",
      startDate: "2023-06-01",
      endDate: "2025-06-01",
      budget: 850000,
      status: "Active",
      logframe: {
        goal: {
          code: "G1", title: "Reduce incidence of waterborne diseases.",
          indicators: [
            { name: "Disease incidence rate per 1000 people", type: IndicatorDataType.NUMBER, direction: IndicatorDirection.DECREASING, baseline: 150, target: 50, results: [140, 110, 80] }
          ],
          outcomes: [
            {
              code: "OC1", title: "Improved access to safe drinking water.",
              indicators: [
                { name: "Percentage of community with access to safe water", type: IndicatorDataType.PERCENTAGE, baseline: 25, target: 95, results: [40, 65, 85] }
              ],
              outputs: [
                {
                  code: "OP1.1", title: "New boreholes constructed and operational.",
                  indicators: [
                    { name: "Number of boreholes constructed", type: IndicatorDataType.NUMBER, baseline: 0, target: 20, results: [5, 12, 18] }
                  ],
                  activities: [
                    { code: "A1.1.1", title: "Survey and drill new boreholes." },
                    { code: "A1.1.2", title: "Train local water management committees." }
                  ]
                }
              ]
            }
          ]
        }
      }
    },
    {
      code: "EDU-2027",
      title: "Girls' Education Empowerment",
      description: "Increasing enrollment and retention rates of girls in secondary education.",
      startDate: "2025-01-01",
      endDate: "2027-12-31",
      budget: 2000000,
      status: "In Design",
      logframe: {
        goal: {
          code: "G1", title: "Empower young girls through quality secondary education.",
          indicators: [
            { name: "Secondary school completion rate for girls", type: IndicatorDataType.PERCENTAGE, baseline: 40, target: 85, results: [42, 50] }
          ],
          outcomes: [
            {
              code: "OC1", title: "Increased enrollment of girls in secondary schools.",
              indicators: [
                { name: "Number of girls enrolled", type: IndicatorDataType.NUMBER, baseline: 500, target: 2000, results: [800, 1200, 1600] }
              ],
              outputs: [
                {
                  code: "OP1.1", title: "School infrastructure upgraded with safe sanitation.",
                  indicators: [
                    { name: "Number of schools with new sanitation facilities", type: IndicatorDataType.NUMBER, baseline: 0, target: 50, results: [10, 25, 40] }
                  ],
                  activities: [
                    { 
                      code: "A1.1.1", 
                      title: "Build separate latrines for girls.",
                      metadata: {
                        crossCuttingIssues: ["Gender equality"],
                        description: "Construct 50 separate latrines with WASH facilities to ensure safety and hygiene for female students."
                      }
                    },
                    { 
                      code: "A1.1.2", 
                      title: "Distribute educational scholarships.",
                      metadata: {
                        crossCuttingIssues: ["Gender equality", "Sustainability"],
                        description: "Provide annual scholarships covering tuition, uniforms, and learning materials for 2,000 vulnerable girls."
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    }
  ];

  for (const pData of sampleProjects) {
    // 1. Create Project
    let project = await projectRepo.findOne({ where: { code: pData.code } });
    if (!project) {
      project = projectRepo.create({
        code: pData.code,
        title: pData.title,
        description: pData.description,
        startDate: new Date(pData.startDate),
        endDate: new Date(pData.endDate),
        budget: pData.budget,
        status: pData.status,
      });
      project = await projectRepo.save(project);
      console.log(`[+] Created Project: ${project.title}`);
    } else {
      console.log(`[=] Project ${project.title} already exists. Skipping.`);
      continue; // Skip seeding logframe if project already exists to prevent duplication
    }

    // 2. Create Goal
    const goalData = pData.logframe.goal;
    const goalNode = await nodeRepo.save(nodeRepo.create({
      projectId: project.id,
      parentId: null,
      type: LogframeNodeType.GOAL,
      code: goalData.code,
      title: goalData.title,
      order: 1
    }));

    await seedIndicators(goalNode.id, goalData.indicators, indicatorRepo, resultRepo);

    // 3. Create Outcomes
    let ocOrder = 1;
    for (const ocData of goalData.outcomes || []) {
      const outcomeNode = await nodeRepo.save(nodeRepo.create({
        projectId: project.id,
        parentId: goalNode.id,
        type: LogframeNodeType.OUTCOME,
        code: ocData.code,
        title: ocData.title,
        order: ocOrder++
      }));

      await seedIndicators(outcomeNode.id, ocData.indicators, indicatorRepo, resultRepo);

      // 4. Create Outputs
      let opOrder = 1;
      for (const opData of ocData.outputs || []) {
        const outputNode = await nodeRepo.save(nodeRepo.create({
          projectId: project.id,
          parentId: outcomeNode.id,
          type: LogframeNodeType.OUTPUT,
          code: opData.code,
          title: opData.title,
          order: opOrder++
        }));

        await seedIndicators(outputNode.id, opData.indicators, indicatorRepo, resultRepo);

        // 5. Create Activities
        let actOrder = 1;
        for (const actData of opData.activities || []) {
          const activityTypes = ["Administration", "Construction", "Planning", "Research/Evaluation", "Resource provision", "Service delivery", "Survey", "Training"];
          const metadata = (actData as any).metadata || {};
          if (!metadata.activityType) {
            metadata.activityType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
          }

          await nodeRepo.save(nodeRepo.create({
            projectId: project.id,
            parentId: outputNode.id,
            type: LogframeNodeType.ACTIVITY,
            code: actData.code,
            title: actData.title,
            order: actOrder++,
            metadata: metadata
          }));
        }
      }
    }
  }

  console.log("\n✅ Advanced Project Seeding Completed Successfully.");
  await SeedDataSource.destroy();
}

async function seedIndicators(nodeId: string, indicatorsData: any[], indicatorRepo: any, resultRepo: any) {
  if (!indicatorsData || indicatorsData.length === 0) return;

  for (const indData of indicatorsData) {
    const indicator = await indicatorRepo.save(indicatorRepo.create({
      nodeId,
      name: indData.name,
      dataType: indData.type,
      direction: indData.direction || IndicatorDirection.INCREASING,
      baselineValue: indData.baseline,
      targetValue: indData.target
    }));

    // Create Results
    if (indData.results) {
      let monthOffset = 1;
      for (const val of indData.results) {
        const d = new Date();
        d.setMonth(d.getMonth() - (6 - monthOffset)); // Historical dates
        
        await resultRepo.save(resultRepo.create({
          indicatorId: indicator.id,
          periodStartDate: new Date(d.getFullYear(), d.getMonth(), 1),
          periodEndDate: new Date(d.getFullYear(), d.getMonth() + 1, 0),
          actualValue: val,
          comment: `Quarterly progress updated. Value recorded: ${val}`
        }));
        monthOffset += 2;
      }
    }
  }
}

seedProjects().catch(err => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
