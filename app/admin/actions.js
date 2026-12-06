"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate, signOut } from "@/lib/auth";
export async function login(previous, form) {
  const h = await headers();
  const error = await authenticate(
    String(form.get("email")).trim(),
    String(form.get("password")),
    h.get("origin")?.startsWith("https://") ||
      process.env.SITE_URL?.startsWith("https://") ||
      false,
  );
  if (error) return error;
  redirect("/admin");
}
export async function logout() {
  await signOut();
  redirect("/admin/login");
}
