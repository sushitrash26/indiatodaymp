import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./store";
const key = "janpatra_session";
const digest = (value) => createHash("sha256").update(value).digest();
export async function signedIn() {
  const token = (await cookies()).get(key)?.value;
  return (
    !!token &&
    !!db()
      .prepare("SELECT 1 FROM sessions WHERE token=? AND expires>?")
      .get(digest(token).toString("hex"), Date.now())
  );
}
export async function requireEditor() {
  if (!(await signedIn())) redirect("/admin/login");
}
export async function authenticate(email, password, secure) {
  const sql = db(),
    now = Date.now();
  sql.prepare("DELETE FROM attempts WHERE at<?").run(now - 600000);
  if (sql.prepare("SELECT COUNT(*) AS n FROM attempts").get().n >= 12)
    return "Too many attempts. Try again in ten minutes.";
  if (
    !process.env.ADMIN_PASSWORD ||
    email !== process.env.ADMIN_EMAIL ||
    !timingSafeEqual(digest(password), digest(process.env.ADMIN_PASSWORD))
  ) {
    sql.prepare("INSERT INTO attempts VALUES(?)").run(now);
    return "Check your email and password.";
  }
  const token = randomBytes(32).toString("hex");
  sql.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
  sql
    .prepare("INSERT INTO sessions VALUES(?,?)")
    .run(digest(token).toString("hex"), now + 43200000);
  (await cookies()).set(key, token, {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 43200,
  });
  return null;
}
export async function signOut() {
  const jar = await cookies(),
    token = jar.get(key)?.value;
  if (token)
    db()
      .prepare("DELETE FROM sessions WHERE token=?")
      .run(digest(token).toString("hex"));
  jar.delete(key);
}
