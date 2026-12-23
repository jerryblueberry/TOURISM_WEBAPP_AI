/**
 * Legacy Mongo connector — no-op stub after Postgres migration.
 * Data access goes through Express API (@/lib/apiClient).
 */
export default async function connectDB() {
  return true;
}

export async function disconnectDB() {
  return true;
}
