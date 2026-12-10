import postgres from "postgres";

export const sql = postgres(process.env.DATABASE_URL!, {
  ssl: "require",
  prepare: false, // required for Supabase's transaction pooler
});