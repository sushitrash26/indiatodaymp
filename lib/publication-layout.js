import "server-only";
import { cache } from "react";
import { first } from "./store";
import { defaultLayout, normalizeLayout } from "./layout-options";

export const publishedLayout = cache(async () => {
  const row = await first("SELECT data, version FROM publication_layout WHERE id=1");
  return row
    ? { layout: normalizeLayout(JSON.parse(row.data)), version: row.version }
    : { layout: defaultLayout, version: 0 };
});
