import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  try {
    const { username, password } = req.body || {};
    if (!username || !password)
      return res.status(400).json({ ok: false, error: "missing_fields" });

    const sql = neon(process.env.DATABASE_URL);

    const rows = await sql`
      SELECT id, username, password_hash
      FROM app_users
      WHERE username = ${username}
      LIMIT 1
    `;

    if (!rows.length)
      return res.status(401).json({ ok: false, error: "invalid_credentials" });

    const user = rows[0];

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok)
      return res.status(401).json({ ok: false, error: "invalid_credentials" });

    const token = jwt.sign(
      { sub: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({ ok: true, token });
  } catch (e) {
    return res.status(500).json({ ok: false, error: "server_error" });
  }
}