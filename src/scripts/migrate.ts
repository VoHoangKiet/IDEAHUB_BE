import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pool } from "../db.js";

async function run(): Promise<void> {
  const sqlPath = resolve(process.cwd(), "src/schema.sql");
  const sql = await readFile(sqlPath, "utf8");
  await pool.query(sql);
  await pool.end();
  console.log("Schema migration completed.");
}

run().catch((error) => {
  console.error("Migration failed", error);
  process.exit(1);
});
