import "reflect-metadata";
import { DataSource } from "typeorm";
import * as dotenv from "dotenv";
import { Project } from "./entities/Project";
import { LogframeNode, LogframeNodeType } from "./entities/LogframeNode";
import { Indicator } from "./entities/Indicator";
import { IndicatorResult } from "./entities/IndicatorResult";
import { User } from "./entities/User";
import { Role } from "./entities/Role";
import { Permission } from "./entities/Permission";
import { SystemList } from "./entities/SystemList";
import { SystemListItem } from "./entities/SystemListItem";
import { FormDefinition } from "./entities/FormDefinition";
import { FormRecord } from "./entities/FormRecord";
import { Report } from "./entities/Report";
import { Attachment, AttachmentType } from "./entities/Attachment";
import { AttendanceRecord } from "./entities/AttendanceRecord";
import { ActivityDisaggregation } from "./entities/ActivityDisaggregation";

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
    Project, LogframeNode, Indicator, IndicatorResult, User, Role, Permission,
    SystemList, SystemListItem, FormDefinition, FormRecord, Report,
    Attachment, AttendanceRecord, ActivityDisaggregation
  ],
});

async function reseed() {
  await SeedDataSource.initialize();
  console.log("✔ Connected to database for ENHANCED RESEEDING\n");

  const queryRunner = SeedDataSource.createQueryRunner();
  await queryRunner.connect();
  
  console.log("[-] Purging existing data...");
  await queryRunner.query("SET FOREIGN_KEY_CHECKS = 0");
  await queryRunner.query("DELETE FROM attendance_records");
  await queryRunner.query("DELETE FROM attachments");
  await queryRunner.query("DELETE FROM logframe_nodes");
  await queryRunner.query("DELETE FROM projects");
  await queryRunner.query("SET FOREIGN_KEY_CHECKS = 1");
  
  const projectRepo = SeedDataSource.getRepository(Project);
  const nodeRepo = SeedDataSource.getRepository(LogframeNode);
  const attendanceRepo = SeedDataSource.getRepository(AttendanceRecord);
  const attachmentRepo = SeedDataSource.getRepository(Attachment);
  const adminUser = await SeedDataSource.getRepository(User).findOneBy({ email: "admin@logalto.com" });

  const projectsData = [
    {
      code: "FOOD-SEC",
      title: "Sustainable Food Security",
      description: "Direct impact agricultural support.",
      partners: ["UNICEF", "Local NGO", "WFP"],
      activities: [
        { title: "Seed Distribution", reach: 50, demo: "mixed" },
        { title: "Irrigation Setup", reach: 30, demo: "mixed" }
      ]
    },
    {
      code: "YOUTH-TECH",
      title: "Youth Tech Hub",
      description: "Digital skills for the next generation.",
      partners: ["Mercy Corps", "Tech Global", "UNESCO"],
      activities: [
        { title: "Coding Bootcamp", reach: 70, demo: "youth_only" },
        { title: "Design Workshop", reach: 45, demo: "youth_only" }
      ]
    },
    {
      code: "INCL-WASH",
      title: "Inclusive WASH Program",
      description: "Clean water for all community members.",
      partners: ["Save the Children", "Red Cross", "WaterAid"],
      activities: [
        { title: "Latrine Construction", reach: 40, demo: "disability_high" },
        { title: "Community Hygiene", reach: 100, demo: "mixed" }
      ]
    }
  ];

  for (const pData of projectsData) {
    const project = await projectRepo.save(projectRepo.create({
      code: pData.code,
      title: pData.title,
      description: pData.description,
      startDate: new Date("2024-01-01"),
      endDate: new Date("2026-12-31"),
      budget: 1500000,
      status: "Active",
      metadata: {
        lists: [{ name: "Organizations", items: pData.partners }]
      }
    }));
    console.log(`[+] Created Project: ${project.title}`);

    for (const act of pData.activities) {
      const activityTypes = ["Administration", "Construction", "Planning", "Research/Evaluation", "Resource provision", "Service delivery", "Survey", "Training"];
      const actNode = await nodeRepo.save(nodeRepo.create({
        projectId: project.id,
        type: LogframeNodeType.ACTIVITY,
        title: act.title,
        order: 1,
        metadata: {
          activityTypes: [activityTypes[Math.floor(Math.random() * activityTypes.length)]],
          isFavorite: Math.random() > 0.7
        }
      }));

      const records = [];
      for (let i = 1; i <= act.reach; i++) {
        let gender = Math.random() > 0.5 ? "Female" : "Male";
        let age = Math.floor(Math.random() * 40) + 15;
        let disability = "None";
        // Ensure organization is ALWAYS one of the partners
        let organization = pData.partners[i % pData.partners.length];

        if (act.demo === "youth_only") age = Math.floor(Math.random() * 10) + 18;
        
        // High disability density for focused activities
        if (act.demo === "disability_high") {
          if (Math.random() > 0.3) {
             const dTypes = ["Physical", "Visual", "Hearing", "Mental", "Speech/Other"];
             disability = dTypes[Math.floor(Math.random() * dTypes.length)];
          }
        } else if (Math.random() > 0.8) {
           disability = "Physical";
        }

        records.push(attendanceRepo.create({
          nodeId: actNode.id,
          no: i,
          name: `Participant ${project.code}-${i}`,
          gender,
          age,
          disabilityStatus: disability,
          organization,
          remark: "Live demo data"
        }));
      }
      await attendanceRepo.save(records);
      console.log(`    [~] Seeded ${act.reach} records for: ${act.title}`);
    }
  }

  console.log("\n✅ Enhanced Reseed Completed. Reports should now be fully populated.");
  await queryRunner.release();
  await SeedDataSource.destroy();
}

reseed().catch(err => {
  console.error("❌ Reseed failed:", err);
  process.exit(1);
});
