"use server";

import { requireEditor } from "@/lib/auth";
import { execute, first } from "@/lib/store";
import { normalizeLayout, validLayout } from "@/lib/layout-options";
import { syncLiveLayout } from "@/lib/live-sync";
import { revalidatePath, revalidateTag } from "next/cache";

export async function publishLayout(rawLayout, version) {
  await requireEditor();
  const layout = normalizeLayout(rawLayout);
  if (!validLayout(layout) || !Number.isSafeInteger(version) || version < 0)
    return { error: "Please check all required labels, links, colors, and keep at least one menu link and homepage section." };

  const currentRow = await first("SELECT data, version FROM publication_layout WHERE id=1");
  const data = JSON.stringify(layout);
  const result = version === 0
    ? await execute("INSERT OR IGNORE INTO publication_layout VALUES(1,?,1)", data)
    : await execute("UPDATE publication_layout SET data=?,version=version+1 WHERE id=1 AND version=?", data, version);
  if (!result.rowsAffected) return { error: "Another editor published first. Reload to start from the latest layout." };

  if (currentRow?.data) {
    await execute("INSERT OR REPLACE INTO publication_layout VALUES(2,?,?)", currentRow.data, currentRow.version || 0);
  }

  revalidateTag("layout", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/layout-preview");
  const nextVersion = version + 1;
  const sync = await syncLiveLayout(layout, nextVersion);
  return {
    version: nextVersion,
    previous: currentRow?.data ? normalizeLayout(JSON.parse(currentRow.data)) : null,
    sync,
  };
}
