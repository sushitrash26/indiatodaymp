import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { first } from "./store";
import { defaultLayout, normalizeLayout } from "./layout-options";

const readPublishedLayout = unstable_cache(
  async () => {
    const row = await first("SELECT data, version FROM publication_layout WHERE id=1");
    return row
      ? { layout: normalizeLayout(JSON.parse(row.data)), version: row.version }
      : { layout: defaultLayout, version: 0 };
  },
  ["publication-layout"],
  { tags: ["layout"], revalidate: 60 },
);

export const publishedLayout = cache(readPublishedLayout);
