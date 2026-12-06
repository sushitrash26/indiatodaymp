import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { execute, first } from "./store";
const key = "janpatra_session";
const digest = (value) => createHash("sha256").update(value).digest();
export async function signedIn() {
  const token = (await cookies()).get(key)?.value;
  return (
    !!token &&
    !!(await first("SELECT 1 FROM sessions WHERE token=? AND expires>?", digest(token).toString("hex"), Date.now()))
  );
}
export async function requireEditor() {
  if (!(await signedIn())) redirect("/admin/login");
}
export async function authenticate(email, password, secure) {
  const now = Date.now();
  await execute("DELETE FROM attempts WHERE at<?", now - 600000);
  if ((await first("SELECT COUNT(*) AS n FROM attempts")).n >= 12)
    return "Too many attempts. Try again in ten minutes.";
  if (
    !process.env.ADMIN_PASSWORD ||
    email !== process.env.ADMIN_EMAIL ||
    !timingSafeEqual(digest(password), digest(process.env.ADMIN_PASSWORD))
  ) {
    await execute("INSERT INTO attempts VALUES(?)", now);
    return "Check your email and password.";
  }
  const token = randomBytes(32).toString("hex");
  await execute("DELETE FROM sessions WHERE expires<=?", now);
  await execute("INSERT INTO sessions VALUES(?,?)", digest(token).toString("hex"), now + 43200000);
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
    await execute("DELETE FROM sessions WHERE token=?", digest(token).toString("hex"));
  jar.delete(key);
}
