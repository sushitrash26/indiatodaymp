import { requireEditor } from "@/lib/auth";
import { publishedLayout } from "@/lib/publication-layout";
import Editor from "./editor";

export default async function LiveLayout() {
  await requireEditor();
  const { layout, version } = await publishedLayout();
  return <Editor initial={layout} version={version} />;
}
