import mysql from "mysql2/promise";
import * as dotenv from "dotenv";

dotenv.config();

async function setup() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "3306"),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS || "",
  });

  const dbName = process.env.DB_NAME || "logalto_db";
  
  console.log(`Creating database "${dbName}" if it doesn't exist...`);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
  console.log("Database created or already exists.");

  await connection.end();
}

setup().catch((err) => {
  console.error("Error setting up database:", err);
  process.exit(1);
});
