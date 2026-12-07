import { requireEditor } from "@/lib/auth";
import { publishedLayout } from "@/lib/publication-layout";
import { first, posts } from "@/lib/store";
import { normalizeLayout } from "@/lib/layout-options";
import Editor from "./editor";

export default async function LiveLayout() {
  await requireEditor();
  const [{ layout, version }, prevRow, allPosts] = await Promise.all([
    publishedLayout(),
    first("SELECT data FROM publication_layout WHERE id=2"),
    posts(),
  ]);
  const previous = prevRow?.data ? normalizeLayout(JSON.parse(prevRow.data)) : null;
  const stories = allPosts.map(({ slug, title }) => ({ slug, title }));
  return <Editor initial={layout} version={version} previous={previous} stories={stories} />;
}
