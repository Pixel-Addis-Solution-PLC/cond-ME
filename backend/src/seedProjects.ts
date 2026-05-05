import "reflect-metadata";
import { DataSource } from "typeorm";
import * as dotenv from "dotenv";
import { Project } from "./entities/Project";
import { LogframeNode, LogframeNodeType } from "./entities/LogframeNode";
import { Indicator, IndicatorDataType, IndicatorDirection } from "./entities/Indicator";
import { IndicatorResult } from "./entities/IndicatorResult";
import { AttendanceRecord } from "./entities/AttendanceRecord";
import { ActivityDisaggregation } from "./entities/ActivityDisaggregation";
import { User } from "./entities/User";
import { Role } from "./entities/Role";
import { Permission } from "./entities/Permission";
import { SystemList } from "./entities/SystemList";
import { SystemListItem } from "./entities/SystemListItem";
import { Attachment } from "./entities/Attachment";
import { FormDefinition } from "./entities/FormDefinition";
import { FormRecord } from "./entities/FormRecord";
import { Report } from "./entities/Report";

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
  entities: [
    Project, LogframeNode, Indicator, IndicatorResult, 
    AttendanceRecord, ActivityDisaggregation,
    User, Role, Permission, SystemList, SystemListItem,
    Attachment, FormDefinition, FormRecord, Report
  ],
});

async function seedProjects() {
  await SeedDataSource.initialize();
  console.log("✔ Connected to database (synchronize: false)\n");

  const projectRepo = SeedDataSource.getRepository(Project);
  const nodeRepo = SeedDataSource.getRepository(LogframeNode);
  const indicatorRepo = SeedDataSource.getRepository(Indicator);
  const resultRepo = SeedDataSource.getRepository(IndicatorResult);
  const disRepo = SeedDataSource.getRepository(ActivityDisaggregation);

  // Define Sample Projects Data
  const sampleProjects = [
    {
      code: "WHH-PEACE",
      title: "WHH- Strengthen contribution of the civil society sector towards the peace building efforts in Amhara Regional State",
      description: "Supporting civil society in peace building efforts within the Amhara Regional State.",
      startDate: "2024-01-01",
      endDate: "2026-12-31",
      budget: 1500000,
      status: "Active",
      logframe: {
        goal: {
          code: "1.1.1", title: "Project Goal for Peace Building",
          indicators: [],
          outcomes: [
            {
              code: "OC1", title: "Strengthened Civil Society",
              indicators: [],
              outputs: [
                {
                  code: "OP1", title: "Coaching and Mobilization",
                  indicators: [],
                  activities: [
                    { 
                      code: "2.1.2", 
                      title: "Mobilize and coach selected 2 networks to become strengthened and coordinated. Atotal of 10 persons for 3 days' 1 times in the project period",
                      actualValue: 200,
                      targetValue: 300,
                      metadata: {
                        startDate: "2025-12-23",
                        status: "COMPLETED",
                        locations: [{ region: "Amhara" }],
                        activityTypes: ["Training"]
                      }
                    },
                    { 
                      code: "2.1.3", 
                      title: "Conduct peace building workshop for community leaders in Amhara region",
                      actualValue: 150,
                      targetValue: 200,
                      metadata: {
                        startDate: "2026-01-15",
                        status: "ACTIVE",
                        locations: [{ region: "Amhara" }],
                        activityTypes: ["Service delivery"]
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    },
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
    }
  ];

  for (const pData of sampleProjects) {
    // 1. Create/Update Project
    let project = await projectRepo.findOne({ where: { code: pData.code } });
    if (project) {
      console.log(`[=] Project ${project.title} already exists. Updating...`);
      project.title = pData.title;
      project.description = pData.description;
      project.startDate = new Date(pData.startDate);
      project.endDate = new Date(pData.endDate);
      project.budget = pData.budget;
      project.status = pData.status;
      project = await projectRepo.save(project);
    } else {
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
    }

    // 2. Create/Update Goal
    const goalData = pData.logframe.goal;
    let goalNode = await nodeRepo.findOne({ where: { projectId: project.id, code: goalData.code, type: LogframeNodeType.GOAL } });
    if (goalNode) {
      goalNode.title = goalData.title;
      goalNode = await nodeRepo.save(goalNode);
    } else {
      goalNode = await nodeRepo.save(nodeRepo.create({
        projectId: project.id,
        parentId: null,
        type: LogframeNodeType.GOAL,
        code: goalData.code,
        title: goalData.title,
        order: 1
      }));
    }

    await seedIndicators(goalNode.id, goalData.indicators, indicatorRepo, resultRepo);

    // 3. Create/Update Outcomes
    let ocOrder = 1;
    for (const ocData of goalData.outcomes || []) {
      let outcomeNode = await nodeRepo.findOne({ where: { projectId: project.id, parentId: goalNode.id, code: ocData.code, type: LogframeNodeType.OUTCOME } });
      if (outcomeNode) {
        outcomeNode.title = ocData.title;
        outcomeNode = await nodeRepo.save(outcomeNode);
      } else {
        outcomeNode = await nodeRepo.save(nodeRepo.create({
          projectId: project.id,
          parentId: goalNode.id,
          type: LogframeNodeType.OUTCOME,
          code: ocData.code,
          title: ocData.title,
          order: ocOrder++
        }));
      }

      await seedIndicators(outcomeNode.id, ocData.indicators, indicatorRepo, resultRepo);

      // 4. Create/Update Outputs
      let opOrder = 1;
      for (const opData of ocData.outputs || []) {
        let outputNode = await nodeRepo.findOne({ where: { projectId: project.id, parentId: outcomeNode.id, code: opData.code, type: LogframeNodeType.OUTPUT } });
        if (outputNode) {
          outputNode.title = opData.title;
          outputNode = await nodeRepo.save(outputNode);
        } else {
          outputNode = await nodeRepo.save(nodeRepo.create({
            projectId: project.id,
            parentId: outcomeNode.id,
            type: LogframeNodeType.OUTPUT,
            code: opData.code,
            title: opData.title,
            order: opOrder++
          }));
        }

        await seedIndicators(outputNode.id, opData.indicators, indicatorRepo, resultRepo);

        // 5. Create/Update Activities
        let actOrder = 1;
        for (const actData of opData.activities || []) {
          const activityTypes = ["Administration", "Construction", "Planning", "Research/Evaluation", "Resource provision", "Service delivery", "Survey", "Training"];
          const metadata = (actData as any).metadata || {};
          if (!metadata.activityType) {
            metadata.activityType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
          }

          let activityNode = await nodeRepo.findOne({ where: { projectId: project.id, parentId: outputNode.id, code: actData.code, type: LogframeNodeType.ACTIVITY } });
          if (activityNode) {
            activityNode.title = actData.title;
            activityNode.metadata = { ...(activityNode.metadata || {}), ...metadata };
            activityNode.actualValue = (actData as any).actualValue;
            activityNode.targetValue = (actData as any).targetValue;
            await nodeRepo.save(activityNode);
            // Seed disaggregations if it's the WHH project
            if (project.code === "WHH-PEACE") {
               await seedDisaggregations(activityNode.id, disRepo);
            }
          } else {
            const newNode = await nodeRepo.save(nodeRepo.create({
              projectId: project.id,
              parentId: outputNode.id,
              type: LogframeNodeType.ACTIVITY,
              code: actData.code,
              title: actData.title,
              order: actOrder++,
              metadata: metadata,
              actualValue: (actData as any).actualValue,
              targetValue: (actData as any).targetValue
            }));
            // Seed disaggregations if it's the WHH project
            if (project.code === "WHH-PEACE") {
               await seedDisaggregations(newNode.id, disRepo);
            }
          }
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

async function seedDisaggregations(nodeId: string, disRepo: any) {
  // Clear existing first
  await disRepo.delete({ nodeId });
  
  const data = [
    { type: "GENDER", category: "Male", value: 120 },
    { type: "GENDER", category: "Female", value: 80 },
    { type: "AGE", category: "Under 30", value: 150 },
    { type: "AGE", category: "30 and Above", value: 50 },
    { type: "DISABILITY", category: "None", value: 190 },
    { type: "DISABILITY", category: "Physical", value: 10 }
  ];
  for (const d of data) {
    await disRepo.save(disRepo.create({ nodeId, ...d }));
  }
}

seedProjects().catch(err => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
