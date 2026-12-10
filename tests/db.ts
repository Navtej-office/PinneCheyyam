import { sql } from "../src/db";

const [{ now }] = await sql`select now()`;
console.log("✅ Connected. Database time:", now);

const tables = await sql`
  select table_name from information_schema.tables
  where table_schema = 'public' order by table_name`;
console.log("📋 Tables:", tables.map((t) => t.table_name).join(", "));

await sql.end();