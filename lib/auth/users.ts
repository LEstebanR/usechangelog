import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { user } from "@/db/neon-auth";

// Better Auth stores emails lowercased; lower() keeps an older mixed-case row matching.
export async function authUserExists(email: string) {
  const rows = await getDb()
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  return rows.length > 0;
}
