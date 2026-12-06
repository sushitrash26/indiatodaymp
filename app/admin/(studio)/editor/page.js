import { requireEditor } from "@/lib/auth";
import { post } from "@/lib/store";
import { notFound } from "next/navigation";
import Editor from "./editor";
export default async function Page({ searchParams }) {
  await requireEditor();
  const { id } = await searchParams;
  const story = id ? await post(String(id), true) : null;
  if (id && !story) notFound();
  return <Editor key={id || "new"} initial={story} />;
}
