import { AppDataSource } from "./data-source";
import { User } from "./entities/User";
import { Role } from "./entities/Role";
import { Permission } from "./entities/Permission";
import { SystemList } from "./entities/SystemList";
import { SystemListItem } from "./entities/SystemListItem";
import { FormDefinition, FormStatus } from "./entities/FormDefinition";
import { Attachment, AttachmentType } from "./entities/Attachment";
import { Project } from "./entities/Project";
import { LogframeNode } from "./entities/LogframeNode";

async function seed() {
  await AppDataSource.initialize();
  console.log("Data Source initialized for seeding.");

  const permissionRepo = AppDataSource.getRepository(Permission);
  const roleRepo = AppDataSource.getRepository(Role);
  const userRepo = AppDataSource.getRepository(User);
  const listRepo = AppDataSource.getRepository(SystemList);
  const itemRepo = AppDataSource.getRepository(SystemListItem);
  const formRepo = AppDataSource.getRepository(FormDefinition);
  const attachmentRepo = AppDataSource.getRepository(Attachment);
  const projectRepo = AppDataSource.getRepository(Project);
  const nodeRepo = AppDataSource.getRepository(LogframeNode);

  // 1. Create Permissions
  const permissionsData = [
    { name: "projects.view", description: "View projects" },
    { name: "projects.create", description: "Create new projects" },
    { name: "projects.edit", description: "Edit existing projects" },
    { name: "projects.delete", description: "Delete projects" },
    { name: "users.manage", description: "Manage users and roles" },
    { name: "indicators.manage", description: "Manage indicators and results" },
  ];

  const permissions: Permission[] = [];
  for (const p of permissionsData) {
    let perm = await permissionRepo.findOneBy({ name: p.name });
    if (!perm) {
      perm = permissionRepo.create(p);
      perm = await permissionRepo.save(perm);
      console.log(`Created permission: ${p.name}`);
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
  }

  const managerRoleData = {
    name: "Project Manager",
    description: "Manage projects and indicators.",
  };

  let managerRole = await roleRepo.findOne({ where: { name: managerRoleData.name } });
  if (!managerRole) {
    managerRole = roleRepo.create(managerRoleData);
    managerRole.permissions = permissions.filter(p => p.name.startsWith("projects") || p.name.startsWith("indicators"));
    managerRole = await roleRepo.save(managerRole);
    console.log("Created Project Manager role.");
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
      name: "Donors",
      isDisaggregation: false,
      hasColor: false,
      items: [
        { name: "USAID" },
        { name: "World Bank" },
        { name: "UNICEF" },
        { name: "Global Fund" },
      ]
    },
    {
      name: "Sectors",
      isDisaggregation: true,
      hasColor: true,
      items: [
        { name: "Health", color: "#EF4444" },
        { name: "Education", color: "#F59E0B" },
        { name: "Water & Sanitation", color: "#3B82F6" },
        { name: "Agriculture", color: "#10B981" },
      ]
    }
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

  console.log("Seeding completed successfully.")
  await AppDataSource.destroy();
}

seed().catch(error => {
  console.error("Error during seeding:", error);
  process.exit(1);
});
