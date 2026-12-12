import { neon } from "@neondatabase/serverless";

export function elevateDb() {
  const connectionString = process.env.ELEVATE_DATABASE_URL;
  if (!connectionString) {
    throw new Error("Ekhaya Elevate database is not configured.");
  }
  return neon(connectionString);
}
