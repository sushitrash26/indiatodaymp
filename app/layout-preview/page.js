import { requireEditor } from "@/lib/auth";
import PaperShell from "@/app/(paper)/paper-shell";
import Home from "@/app/(paper)/page";

export const metadata = { robots: { index: false, follow: false } };
export default async function Preview() {
  await requireEditor();
  return <PaperShell preview><Home /></PaperShell>;
}
