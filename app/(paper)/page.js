import { HomeSections, LayoutText } from "@/app/layout-view";
import { refreshPublisherFeed } from "@/lib/publisher-feed";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Radio, Zap } from "lucide-react";
import { desks } from "@/app/news";
import { posts, mostRead, picksPage } from "@/lib/store";
import { Cover, Rule, StoryLink, Timeline, stamp } from "@/app/components";
import PicksFeed from "./picks-feed";
import StoryCarousel from "./story-carousel";
import HeadlineStrip from "./headline-strip";

export default async function Home() {
  await refreshPublisherFeed();
  const popular = await mostRead();
  const items = await posts();
  if (!items.length) return <h1>अगले संस्करण की तैयारी जारी है</h1>;
  const featured = items.find(s => s.featured);
  const demoLead = featured?.slug === "delimitation-debate" && featured.version === 1;
  const lead = demoLead ? (items.find(s => s.feedManaged) || featured) : (featured || items[0]),
    latest = items[0];
  const picks = await picksPage(lead.slug);
  const slides = [
    lead,
    ...items.filter((s) => s.slug !== lead.slug && s.cover),
  ].slice(0, 6);
  return (
    <>
      <HeadlineStrip
        headlines={items.map(({ slug, title }) => ({ slug, title }))}
      />
      <div className="flash">
        <Link href="/updates">
          <Zap size={16} fill="currentColor" /> ब्रेकिंग
        </Link>
        <StoryLink story={latest} slot="flash">
          {latest.title}
        </StoryLink>
        <ArrowRight size={17} />
      </div>
      <HomeSections front={<div className="front">
        <section className="lead-section">
          <Rule aside={<small className="latin">TOP STORY</small>}><LayoutText field="lead" /></Rule>
          <StoryCarousel count={slides.length}>
            {slides.map((story, index) => (
              <StoryLink
                key={story.slug}
                story={story}
                slot="lead"
                className={"lead " + (!story.cover ? "text-only" : "")}
              >
                {story.cover && (
                  <div className="lead-photo">
                    <Cover
                      story={story}
                      fetchPriority={index === 0 ? "high" : "auto"}
                    />
                  </div>
                )}
                <div className="lead-type">
                  <span className="lead-tag">
                    {desks[story.desk]} <i /> {story.topic}
                  </span>
                  <h1>{story.title}</h1>
                  <p>{story.summary}</p>
                  <div className="lead-bottom">
                    <span>
                      {story.author} <b>·</b> {stamp(story.created)}
                    </span>
                    <span className="round-arrow">
                      <ArrowUpRight size={18} />
                    </span>
                  </div>
                </div>
              </StoryLink>
            ))}
          </StoryCarousel>
        </section>
        <aside className="wire">
          <Rule aside={<Radio color="#c52924" size={20} />}><LayoutText field="updates" /></Rule>
          <Timeline items={items.slice(0, 3)} />
          <Link className="more" href="/updates">
            सभी अपडेट <ArrowRight size={15} />
          </Link>
        </aside>
      </div>
      } picks={picks.items.length > 0 && (
        <section className="picks">
          <Rule aside={<small className="latin">EDITOR’S PICKS</small>}>
            <LayoutText field="picks" />
          </Rule>
          <PicksFeed key={JSON.stringify(picks)} initial={picks} lead={lead.slug} />
        </section>
      )}
      popular={popular.length > 0 && (
        <section className="popular">
          <Rule aside={<small className="latin">LAST 24 HOURS</small>}>
            <LayoutText field="popular" />
          </Rule>
          <ol>
            {popular.map((s) => (
              <li key={s.slug}>
                <StoryLink story={s} slot="most-read">
                  {s.title}
                </StoryLink>
              </li>
            ))}
          </ol>
        </section>
      )} />
    </>
  );
}
