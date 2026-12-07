import { schedulePublisherFeedRefresh } from "@/lib/publisher-feed";
import { Timeline } from "@/app/components";
import { posts } from "@/lib/store";
import { stamp } from "@/app/components";
export const metadata = { title: "न्यूज़ फ्लैश" };
export default async function Updates() {
  schedulePublisherFeedRefresh();
  const days = Object.groupBy(await posts(), (s) => stamp(s.created));
  return (
    <section className="listing">
      <h1>न्यूज़ फ्लैश</h1>
      {Object.entries(days).map(([day, items]) => (
        <section key={day}>
          <h2>{day}</h2>
          <Timeline items={items} />
        </section>
      ))}
    </section>
  );
}
