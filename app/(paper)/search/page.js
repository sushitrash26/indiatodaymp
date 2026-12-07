import { schedulePublisherFeedRefresh } from "@/lib/publisher-feed";
import { desks } from "@/app/news";
import { posts } from "@/lib/store";
import { StoryList } from "@/app/components";
export const metadata = { title: "खबरें खोजें" };
export default async function Search({ searchParams }) {
  schedulePublisherFeedRefresh();
  const input = (await searchParams).q;
  const q = (typeof input === "string" ? input : "").trim();
  const items = (await posts()).filter((s) =>
    [s.title, s.summary, s.topic, s.place, desks[s.desk], s.slug]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <section className="listing">
      <h1>खबरें खोजें</h1>
      <form action="/search">
        <input
          aria-label="शब्द या विषय"
          autoFocus
          name="q"
          defaultValue={q}
          placeholder="शब्द, विषय या शहर लिखें"
        />
        <button>खोजें</button>
      </form>
      {q && <p>{items.length} परिणाम</p>}
      <StoryList items={items} />
    </section>
  );
}
