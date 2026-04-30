import "reflect-metadata";
import { DataSource } from "typeorm";
import * as dotenv from "dotenv";
import { User } from "./entities/User";
import { Role } from "./entities/Role";
import { Permission } from "./entities/Permission";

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
  entities: [User, Role, Permission],
});

// ─── Permission definitions ───────────────────────────────────────────────────

const PERMISSIONS = [
  // Dashboard
  { name: "dashboard.view",       description: "View dashboard widgets" },

  // Projects
  { name: "projects.view",        description: "View projects" },
  { name: "projects.create",      description: "Create projects" },
  { name: "projects.edit",        description: "Edit projects" },
  { name: "projects.delete",      description: "Delete projects" },

  // Logframe
  { name: "logframe.view",        description: "View logframes" },
  { name: "logframe.create",      description: "Add logframe nodes" },
  { name: "logframe.edit",        description: "Edit logframe nodes" },
  { name: "logframe.delete",      description: "Delete logframe nodes" },

  // Indicators
  { name: "indicators.view",      description: "View indicators" },
  { name: "indicators.create",    description: "Add indicators" },
  { name: "indicators.edit",      description: "Edit indicators" },
  { name: "indicators.delete",    description: "Delete indicators" },

  // Results
  { name: "results.view",         description: "View indicator results" },
  { name: "results.create",       description: "Add indicator results" },
  { name: "results.edit",         description: "Edit indicator results" },
  { name: "results.delete",       description: "Delete indicator results" },

  // Activities
  { name: "activities.view",      description: "View activities" },
  { name: "activities.create",    description: "Add activities" },
  { name: "activities.edit",      description: "Edit activities" },
  { name: "activities.delete",    description: "Delete activities" },

  // Forms
  { name: "forms.view",           description: "View forms" },
  { name: "forms.create",         description: "Design forms" },
  { name: "forms.edit",           description: "Update forms" },
  { name: "forms.delete",         description: "Delete forms" },

  // Analytics
  { name: "analytics.view",       description: "View analytics & reports" },

  // Files
  { name: "files.view",           description: "View files" },
  { name: "files.create",         description: "Upload files" },
  { name: "files.edit",           description: "Update files" },
  { name: "files.delete",         description: "Delete files" },

  // Attendance
  { name: "attendance.view",      description: "View attendance" },
  { name: "attendance.create",    description: "Create attendance sessions" },
  { name: "attendance.edit",      description: "Update attendance" },
  { name: "attendance.delete",    description: "Delete attendance" },

  // Users
  { name: "users.view",           description: "View users" },
  { name: "users.create",         description: "Invite users" },
  { name: "users.edit",           description: "Update users" },
  { name: "users.delete",         description: "Delete users" },

  // Roles
  { name: "roles.view",           description: "View roles" },
  { name: "roles.create",         description: "Create roles" },
  { name: "roles.edit",           description: "Update roles" },
  { name: "roles.delete",         description: "Delete roles" },

  // System Lists
  { name: "lists.view",           description: "View system lists" },
  { name: "lists.create",         description: "Create system lists" },
  { name: "lists.edit",           description: "Update system lists" },
  { name: "lists.delete",         description: "Delete system lists" },

  // Settings
  { name: "settings.view",        description: "View settings" },
  { name: "settings.edit",        description: "Update settings" },
];

// ─── Role definitions ─────────────────────────────────────────────────────────

const ROLES: {
  name: string;
  description: string;
  permissions: "ALL" | ((name: string) => boolean);
}[] = [
  {
    name: "Administrator",
    description: "Full access to all system features.",
    permissions: "ALL",
  },
  {
    name: "Project Manager",
    description: "Manage projects, logframes, indicators, and activities.",
    permissions: (name) =>
      name.includes(".view") ||
      name.startsWith("projects.") ||
      name.startsWith("logframe.") ||
      name.startsWith("indicators.") ||
      name.startsWith("results.") ||
      name.startsWith("activities."),
  },
  {
    name: "Field Officer",
    description: "Enter data and view project information.",
    permissions: (name) =>
      name.endsWith(".view") ||
      name === "results.create" ||
      name === "attendance.create" ||
      name === "attendance.edit",
  },
  {
    name: "Viewer",
    description: "Read-only access to all modules.",
    permissions: (name) => name.endsWith(".view"),
  },
];

// ─── User definitions ─────────────────────────────────────────────────────────

const USERS = [
  {
    email: "admin@logalto.com",
    name: "System Admin",
    password: "admin123",
    roleName: "Administrator",
  },
  {
    email: "manager@logalto.com",
    name: "Wondwosen Gizachew",
    password: "manager123",
    roleName: "Project Manager",
  },
  {
    email: "officer@logalto.com",
    name: "Tigist Bekele",
    password: "officer123",
    roleName: "Field Officer",
  },
];

// ─── Seeder ───────────────────────────────────────────────────────────────────

async function seedRoles() {
  await SeedDataSource.initialize();
  console.log("✔  Connected (synchronize: false — schema untouched)\n");

  const permRepo = SeedDataSource.getRepository(Permission);
  const roleRepo = SeedDataSource.getRepository(Role);
  const userRepo = SeedDataSource.getRepository(User);

  // 1. Upsert permissions
  console.log("── Permissions ──────────────────────────────");
  const savedPerms: Permission[] = [];

  for (const p of PERMISSIONS) {
    let perm = await permRepo.findOneBy({ name: p.name });
    if (!perm) {
      perm = permRepo.create(p);
      perm = await permRepo.save(perm);
      console.log(`  [NEW] ${p.name}`);
    } else {
      perm.description = p.description;
      perm = await permRepo.save(perm);
      console.log(`  [OK ] ${p.name}`);
    }
    savedPerms.push(perm);
  }

  // 2. Upsert roles + assign permissions
  console.log("\n── Roles ────────────────────────────────────");
  const savedRoles: Record<string, Role> = {};

  for (const r of ROLES) {
    let role = await roleRepo.findOne({
      where: { name: r.name },
      relations: ["permissions"],
    });

    const assigned =
      r.permissions === "ALL"
        ? savedPerms
        : savedPerms.filter((p) => (r.permissions as (n: string) => boolean)(p.name));

    if (!role) {
      role = roleRepo.create({ name: r.name, description: r.description });
      role.permissions = assigned;
      role = await roleRepo.save(role);
      console.log(`  [NEW] ${r.name}  (${assigned.length} permissions)`);
    } else {
      role.description = r.description;
      role.permissions = assigned;
      role = await roleRepo.save(role);
      console.log(`  [OK ] ${r.name}  (${assigned.length} permissions)`);
    }

    savedRoles[r.name] = role;
  }

  // 3. Upsert users
  console.log("\n── Users ────────────────────────────────────");

  for (const u of USERS) {
    const role = savedRoles[u.roleName];
    if (!role) {
      console.warn(`  [SKIP] ${u.email} — role "${u.roleName}" not found`);
      continue;
    }

    let user = await userRepo.findOneBy({ email: u.email });
    if (!user) {
      user = userRepo.create({
        email: u.email,
        name: u.name,
        password: u.password,
        roleId: role.id,
      });
      await userRepo.save(user);
      console.log(`  [NEW] ${u.email}  →  ${u.roleName}`);
    } else {
      user.name = u.name;
      user.password = u.password;
      user.roleId = role.id;
      await userRepo.save(user);
      console.log(`  [OK ] ${u.email}  →  ${u.roleName}`);
    }
  }

  console.log("\n✅ Role seeding completed successfully.");
  await SeedDataSource.destroy();
}

seedRoles().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
