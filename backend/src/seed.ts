import "reflect-metadata";
import { DataSource } from "typeorm";
import * as dotenv from "dotenv";
import { User } from "./entities/User";
import { Role } from "./entities/Role";
import { Permission } from "./entities/Permission";
import { SystemList } from "./entities/SystemList";
import { SystemListItem } from "./entities/SystemListItem";
import { FormDefinition, FormStatus } from "./entities/FormDefinition";
import { Attachment, AttachmentType } from "./entities/Attachment";
import { Project } from "./entities/Project";
import { LogframeNode } from "./entities/LogframeNode";
import { Indicator } from "./entities/Indicator";
import { IndicatorResult } from "./entities/IndicatorResult";
import { FormRecord } from "./entities/FormRecord";
import { Report } from "./entities/Report";
import { AttendanceSession } from "./entities/AttendanceSession";
import { AttendanceRecord } from "./entities/AttendanceRecord";

dotenv.config();

// Dedicated seed DataSource — synchronize is FALSE so the schema is never altered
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
    User, Role, Permission,
    SystemList, SystemListItem,
    FormDefinition, FormRecord,
    Report, Attachment,
    AttendanceSession, AttendanceRecord,
  ],
});

async function seed() {
  await SeedDataSource.initialize();
  console.log("Seed DataSource initialized (synchronize: false — schema untouched).");

  const permissionRepo = SeedDataSource.getRepository(Permission);
  const roleRepo = SeedDataSource.getRepository(Role);
  const userRepo = SeedDataSource.getRepository(User);
  const listRepo = SeedDataSource.getRepository(SystemList);
  const itemRepo = SeedDataSource.getRepository(SystemListItem);
  const formRepo = SeedDataSource.getRepository(FormDefinition);
  const attachmentRepo = SeedDataSource.getRepository(Attachment);
  const projectRepo = SeedDataSource.getRepository(Project);
  const nodeRepo = SeedDataSource.getRepository(LogframeNode);

  // 1. Create Permissions
  const permissionsData = [
    // Dashboard
    { name: "dashboard.view", description: "View dashboard widgets" },
    
    // Projects
    { name: "projects.view", description: "View projects" },
    { name: "projects.create", description: "Create projects" },
    { name: "projects.edit", description: "Edit projects" },
    { name: "projects.delete", description: "Delete projects" },
    
    // Logframe & Nodes
    { name: "logframe.view", description: "View logframes" },
    { name: "logframe.create", description: "Add logframe nodes" },
    { name: "logframe.edit", description: "Edit logframe nodes" },
    { name: "logframe.delete", description: "Delete logframe nodes" },
    
    // Indicators
    { name: "indicators.view", description: "View indicators" },
    { name: "indicators.create", description: "Add indicators" },
    { name: "indicators.edit", description: "Edit indicators" },
    { name: "indicators.delete", description: "Delete indicators" },

    // Results
    { name: "results.view", description: "View indicator results" },
    { name: "results.create", description: "Add indicator results" },
    { name: "results.edit", description: "Edit indicator results" },
    { name: "results.delete", description: "Delete indicator results" },
    
    // Activities
    { name: "activities.view", description: "View activities" },
    { name: "activities.create", description: "Add activities" },
    { name: "activities.edit", description: "Edit activities" },
    { name: "activities.delete", description: "Delete activities" },

    // Forms
    { name: "forms.view", description: "View forms" },
    { name: "forms.create", description: "Design forms" },
    { name: "forms.edit", description: "Update forms" },
    { name: "forms.delete", description: "Delete forms" },
    
    // Analytics
    { name: "analytics.view", description: "View analytics" },
    
    // Files
    { name: "files.view", description: "View files" },
    { name: "files.create", description: "Upload files" },
    { name: "files.edit", description: "Update files" },
    { name: "files.delete", description: "Delete files" },
    
    // Attendance
    { name: "attendance.view", description: "View attendance" },
    { name: "attendance.create", description: "Create attendance sessions" },
    { name: "attendance.edit", description: "Update attendance" },
    { name: "attendance.delete", description: "Delete attendance" },
    
    // Users
    { name: "users.view", description: "View users" },
    { name: "users.create", description: "Invite users" },
    { name: "users.edit", description: "Update users" },
    { name: "users.delete", description: "Delete users" },

    // Roles
    { name: "roles.view", description: "View roles" },
    { name: "roles.create", description: "Create roles" },
    { name: "roles.edit", description: "Update roles" },
    { name: "roles.delete", description: "Delete roles" },

    // System Lists
    { name: "lists.view", description: "View system lists" },
    { name: "lists.create", description: "Create system lists" },
    { name: "lists.edit", description: "Update system lists" },
    { name: "lists.delete", description: "Delete system lists" },

    // General Settings
    { name: "settings.view", description: "View settings" },
    { name: "settings.edit", description: "Update settings" },
  ];

  const permissions: Permission[] = [];
  for (const p of permissionsData) {
    let perm = await permissionRepo.findOneBy({ name: p.name });
    if (!perm) {
      perm = permissionRepo.create(p);
      perm = await permissionRepo.save(perm);
      console.log(`Created permission: ${p.name}`);
    } else {
      perm.description = p.description;
      await permissionRepo.save(perm);
    }
    permissions.push(perm);
  }

  // 2. Create Roles
  const adminRoleData = {
    name: "Administrator",
    description: "Full access to all system features.",
  };

  let adminRole = await roleRepo.findOne({ where: { name: adminRoleData.name }, relations: ["permissions"] });
  if (!adminRole) {
    adminRole = roleRepo.create(adminRoleData);
    adminRole.permissions = permissions;
    adminRole = await roleRepo.save(adminRole);
    console.log("Created Administrator role.");
  } else {
    adminRole.permissions = permissions;
    await roleRepo.save(adminRole);
    console.log("Updated Administrator role permissions.");
  }

  const managerRoleData = {
    name: "Project Manager",
    description: "Manage projects, indicators, and activities.",
  };

  let managerRole = await roleRepo.findOne({ where: { name: managerRoleData.name }, relations: ["permissions"] });
  if (!managerRole) {
    managerRole = roleRepo.create(managerRoleData);
    managerRole.permissions = permissions.filter(p => 
      p.name.includes(".view") || 
      p.name.startsWith("projects.") || 
      p.name.startsWith("indicators.") || 
      p.name.startsWith("logframe.") ||
      p.name.startsWith("results.") ||
      p.name.startsWith("activities.")
    );
    managerRole = await roleRepo.save(managerRole);
    console.log("Created Project Manager role.");
  } else {
    managerRole.permissions = permissions.filter(p => 
      p.name.includes(".view") || 
      p.name.startsWith("projects.") || 
      p.name.startsWith("indicators.") || 
      p.name.startsWith("logframe.") ||
      p.name.startsWith("results.") ||
      p.name.startsWith("activities.")
    );
    await roleRepo.save(managerRole);
    console.log("Updated Project Manager role permissions.");
  }

  // 3. Create Users
  const usersData = [
    {
      email: "admin@logalto.com",
      name: "System Admin",
      password: "admin123",
      roleId: adminRole.id,
    },
    {
      email: "manager@logalto.com",
      name: "Wondwosen Gizachew",
      password: "manager123",
      roleId: managerRole.id,
    }
  ];

  for (const u of usersData) {
    let user = await userRepo.findOneBy({ email: u.email });
    if (!user) {
      user = userRepo.create(u);
      console.log(`Creating user: ${u.email}`);
    } else {
      user.password = u.password;
      user.roleId = u.roleId;
      user.name = u.name;
      console.log(`Updating existing user: ${u.email}`);
    }
    await userRepo.save(user);
  }

  // 4. Create System Lists
  const listsData = [
    {
      name: "Donors",
      isDisaggregation: false,
      hasColor: false,
      items: [
        { name: "EBRD" }, { name: "FAO" }, { name: "FIDA" },
        { name: "Gates Foundation" }, { name: "IADB" }, { name: "ILO" },
        { name: "ISDB" }, { name: "UNEP" }, { name: "UNHCR" },
        { name: "UNIDO" }, { name: "USAID" }, { name: "World Bank" },
        { name: "UNICEF" }, { name: "Global Fund" }, { name: "EU" },
        { name: "DFID" }, { name: "GIZ" }, { name: "JICA" },
      ]
    },
    {
      name: "Sectors",
      isDisaggregation: true,
      hasColor: true,
      items: [
        { name: "Agriculture", color: "#10B981" },
        { name: "DRR", color: "#F59E0B" },
        { name: "Economic development", color: "#3B82F6" },
        { name: "Education", color: "#8B5CF6" },
        { name: "Emergencies", color: "#EF4444" },
        { name: "Environment", color: "#059669" },
        { name: "Governance", color: "#6366F1" },
        { name: "Health", color: "#EC4899" },
        { name: "Human rights", color: "#F97316" },
        { name: "WASH", color: "#0EA5E9" },
      ]
    },
    {
      name: "Implementing Partners",
      isDisaggregation: false,
      hasColor: false,
      items: [
        { name: "COND" }, { name: "REST" }, { name: "ORDA" },
        { name: "HUNDEE" }, { name: "ACORD" }, { name: "CARE Ethiopia" },
        { name: "Save the Children" }, { name: "Oxfam" }, { name: "IRC" },
        { name: "World Vision" },
      ]
    },
    {
      name: "Division Units",
      isDisaggregation: false,
      hasColor: false,
      items: [
        { name: "HQ" }, { name: "Addis Ababa" }, { name: "Amhara" },
        { name: "Oromia" }, { name: "SNNPR" }, { name: "Tigray" },
        { name: "Somali" }, { name: "Afar" }, { name: "Benishangul-Gumuz" },
        { name: "Gambella" }, { name: "Harari" }, { name: "Dire Dawa" },
      ]
    },
    {
      name: "Activity types",
      isDisaggregation: true,
      hasColor: true,
      items: [
        { name: "Administration", color: "#10B981" },
        { name: "Construction", color: "#3B82F6" },
        { name: "Planning", color: "#A78BFA" },
        { name: "Research/Evaluation", color: "#B45309" },
        { name: "Resource provision", color: "#60A5FA" },
        { name: "Service delivery", color: "#FBBF24" },
        { name: "Survey", color: "#FCD34D" },
        { name: "Training", color: "#FDE68A" },
      ]
    },
    {
      name: "Cross-cutting Issues",
      isDisaggregation: true,
      hasColor: false,
      items: [
        { name: "Gender equality" },
        { name: "Youth" },
        { name: "Disability inclusion" },
        { name: "Environment" },
        { name: "HIV/AIDS" },
        { name: "Human rights" },
        { name: "Governance" },
      ]
    },
    {
      name: "Genders",
      isDisaggregation: true,
      hasColor: false,
      items: [{ name: "Male" }, { name: "Female" }]
    },
    {
      name: "Cross-Cutting Issues",
      isDisaggregation: false,
      hasColor: false,
      items: [
        { name: "Gender equality" },
        { name: "HIV" },
        { name: "Sustainability" },
      ]
    },
    {
      name: "Age Groups",
      isDisaggregation: true,
      hasColor: false,
      items: [{ name: "Under 30" }, { name: "Above 30" }]
    },
    {
      name: "Disability Status",
      isDisaggregation: true,
      hasColor: false,
      items: [
        { name: "Visually impaired" }, { name: "Hard of hearing" },
        { name: "Physical" }, { name: "Intellectual" },
        { name: "Other" }, { name: "None" },
      ]
    },
  ];

  for (const lData of listsData) {
    let list = await listRepo.findOne({ where: { name: lData.name } });
    if (!list) {
      const { items, ...data } = lData;
      const newList = listRepo.create(data);
      const savedList = await listRepo.save(newList);
      console.log(`Created system list: ${lData.name}`);
      
      if (items) {
        const listItems = items.map(i => itemRepo.create({ ...i, systemListId: savedList.id }));
        await itemRepo.save(listItems);
      }
    }
  }

  // 5. Create Sample Forms
  const sampleForms = [
    {
      title: "Training Evaluation Form",
      description: "Feedback form for beneficiaries after attending technical training sessions.",
      status: FormStatus.PUBLISHED,
      sections: [
        {
          id: "sec-1",
          title: "General Information",
          order: 1,
          fields: [
            { id: "f-1", type: "text", label: "Full Name", required: true },
            { id: "f-2", type: "date", label: "Training Date", required: true },
            { id: "f-3", type: "select", label: "Training Topic", required: true, options: ["Agriculture", "Health", "Water Management"] },
          ]
        },
        {
          id: "sec-2",
          title: "Quality of Training",
          order: 2,
          fields: [
            { id: "f-4", type: "number", label: "Rating (1-5)", required: true, config: { min: 1, max: 5 } },
            { id: "f-5", type: "text", label: "Key Takeaways", required: false },
          ]
        }
      ]
    },
    {
      title: "Field Visit Report",
      description: "Standard report for project officers during site visits.",
      status: FormStatus.DRAFT,
      sections: [
        {
          id: "sec-1",
          title: "Visit Details",
          order: 1,
          fields: [
            { id: "f-1", type: "text", label: "Location", required: true },
            { id: "f-2", type: "date", label: "Date", required: true },
            { id: "f-3", type: "indicator_link", label: "Linked Indicator", required: false },
          ]
        }
      ]
    }
  ];

  for (const fData of sampleForms) {
    const existingForm = await formRepo.findOne({ where: { title: fData.title } });
    if (!existingForm) {
      const newForm = formRepo.create(fData as any);
      await formRepo.save(newForm);
      console.log(`Created sample form: ${fData.title}`);
    }
  }

  // 6. Create Sample Attachments
  const sampleProject = await projectRepo.findOne({ where: {} });
  const sampleNode = await nodeRepo.findOne({ where: {} });
  const adminUser = await userRepo.findOneBy({ email: "admin@logalto.com" });

  const attachmentsData = [
    {
      name: "Project Overview",
      type: AttachmentType.LINK,
      url: "https://docs.google.com/document/d/example",
      projectId: sampleProject?.id || null,
      nodeId: sampleNode?.id || null,
      uploadedById: adminUser?.id || null,
    },
    {
      name: "Field Report Q1.pdf",
      type: AttachmentType.FILE,
      url: "/uploads/sample-field-report.pdf",
      mimeType: "application/pdf",
      size: 204800,
      projectId: sampleProject?.id || null,
      nodeId: sampleNode?.id || null,
      uploadedById: adminUser?.id || null,
    },
    {
      name: "Site Photo",
      type: AttachmentType.IMAGE,
      url: "/uploads/sample-site-photo.jpg",
      mimeType: "image/jpeg",
      size: 512000,
      projectId: sampleProject?.id || null,
      nodeId: null,
      uploadedById: adminUser?.id || null,
    },
  ];

  for (const aData of attachmentsData) {
    const existing = await attachmentRepo.findOne({ where: { name: aData.name } });
    if (!existing) {
      const attachment = attachmentRepo.create(aData as any);
      await attachmentRepo.save(attachment);
      console.log(`Created attachment: ${aData.name}`);
    }
  }

  console.log("✅ Seeding completed successfully.");
  await SeedDataSource.destroy();
}

seed().catch(error => {
  console.error("Error during seeding:", error);
  process.exit(1);
});
