import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  try {
    const { username, password } = req.body || {};
    if (!username || !password)
      return res.status(400).json({ ok: false, error: "missing_fields" });

    const password_hash = await bcrypt.hash(password, 12);

    const sql = neon(process.env.DATABASE_URL);

    await sql`
      INSERT INTO app_users (username, password_hash)
      VALUES (${username}, ${password_hash})
    `;

    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: "server_error" });
  }
}