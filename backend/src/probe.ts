import { AppDataSource } from "./data-source";

async function probe() {
  try {
    await AppDataSource.initialize();
    console.log("Looking for foreign keys on logframe_nodes...");
    const results = await AppDataSource.query(`
      SELECT CONSTRAINT_NAME 
      FROM information_schema.KEY_COLUMN_USAGE 
      WHERE TABLE_NAME = 'logframe_nodes' 
      AND TABLE_SCHEMA = 'logalto_db';
    `);
    console.log("Constraints found:", JSON.stringify(results, null, 2));
    await AppDataSource.destroy();
  } catch (error) {
    console.error("Probe failed:", error);
  }
}

probe();
