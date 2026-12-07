import { schedulePublisherFeedRefresh } from "@/lib/publisher-feed";
import { notFound } from "next/navigation";
import { desks } from "@/app/news";
import { posts } from "@/lib/store";
import { StoryList } from "@/app/components";
export function generateStaticParams() {
  return Object.keys(desks).map((desk) => ({ desk }));
}
export async function generateMetadata({ params }) {
  return { title: desks[(await params).desk] };
}
export default async function Section({ params }) {
  schedulePublisherFeedRefresh();
  const { desk } = await params;
  if (!Object.hasOwn(desks, desk)) notFound();
  return (
    <section className="listing">
      <h1>{desks[desk]}</h1>
      <StoryList items={(await posts()).filter((s) => s.desk === desk || s.categories?.includes(desks[desk]))} />
    </section>
  );
}
