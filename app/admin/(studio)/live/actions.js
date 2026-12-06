"use server";

import { requireEditor } from "@/lib/auth";
import { execute } from "@/lib/store";
import { validLayout } from "@/lib/layout-options";
import { syncLiveLayout } from "@/lib/live-sync";
import { revalidatePath } from "next/cache";

export async function publishLayout(layout, version) {
  await requireEditor();
  if (!validLayout(layout) || !Number.isSafeInteger(version) || version < 0)
    return { error: "Use a label for every heading and link, and keep at least one menu link and homepage section." };
  const data = JSON.stringify(layout);
  const result = version === 0
    ? await execute("INSERT OR IGNORE INTO publication_layout VALUES(1,?,1)", data)
    : await execute("UPDATE publication_layout SET data=?,version=version+1 WHERE id=1 AND version=?", data, version);
  if (!result.rowsAffected) return { error: "Another editor published first. Reload to start from the latest layout." };
  revalidatePath("/", "layout");
  revalidatePath("/layout-preview");
  const nextVersion = version + 1;
  const sync = await syncLiveLayout(layout, nextVersion);
  return { version: nextVersion, sync };
}
