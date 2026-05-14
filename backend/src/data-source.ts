import "reflect-metadata";
import * as dotenv from "dotenv";

// Load environment variables FIRST
dotenv.config();

import { DataSource } from "typeorm";
import { Project } from "./entities/Project";
import { LogframeNode } from "./entities/LogframeNode";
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
import { Attachment } from "./entities/Attachment";
import { AttendanceRecord } from "./entities/AttendanceRecord";
import { ActivityDisaggregation } from "./entities/ActivityDisaggregation";

export const AppDataSource = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306"),
  username: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "logalto_db",
  synchronize: false, // Auto-create tables for dev
  logging: true,
  entities: [
    Project, 
    LogframeNode, 
    Indicator, 
    IndicatorResult, 
    User, 
    Role, 
    Permission, 
    SystemList, 
    SystemListItem,
    FormDefinition,
    FormRecord,
    Report,
    Attachment,
    AttendanceRecord,
    ActivityDisaggregation,
  ],
  migrations: [],
  subscribers: [],
}); 
