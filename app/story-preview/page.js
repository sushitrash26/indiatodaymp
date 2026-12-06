import { requireEditor } from "@/lib/auth";
import PaperShell from "@/app/(paper)/paper-shell";
import StoryPreview from "./preview-client";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Page() {
  await requireEditor();
  return (
    <PaperShell preview>
      <StoryPreview />
    </PaperShell>
  );
}
