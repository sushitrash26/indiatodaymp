import {
  HomeSections,
  LayoutBreaking,
  LayoutText,
  LayoutTimeline,
  LayoutWidget,
} from "@/app/layout-view";
import { publishedLayout } from "@/lib/publication-layout";
import { schedulePublisherFeedRefresh } from "@/lib/publisher-feed";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Radio } from "lucide-react";
import { desks } from "@/app/news";
import { posts, popularPage, picksPage } from "@/lib/store";
import { Cover, Rule, StoryLink, StoryList, stamp } from "@/app/components";
import PicksFeed from "./picks-feed";
import PopularFeed from "./popular-feed";
import StoryCarousel from "./story-carousel";
import HeadlineStrip from "./headline-strip";

export default async function Home() {
  schedulePublisherFeedRefresh();
  const [{ layout }, popular, items] = await Promise.all([
    publishedLayout(),
    popularPage(null, 4),
    posts(),
  ]);
  if (!items.length) return <h1>अगले संस्करण की तैयारी जारी है</h1>;
  const pinned = layout.pinnedLeadSlug
    ? items.find((s) => s.slug === layout.pinnedLeadSlug)
    : null;
  const featured = items.find((s) => s.featured);
  const demoLead = featured?.slug === "delimitation-debate" && featured.version === 1;
  const lead = pinned || (demoLead ? items.find((s) => s.feedManaged) || featured : featured || items[0]);
  const latest = items[0];
  const picksLimit = layout.counts?.picks || 3;
  const leadCount = layout.counts?.leadSlides || 6;
  const picks = await picksPage(lead.slug, null, picksLimit);
  const slides = [
    lead,
    ...items.filter((s) => s.slug !== lead.slug && s.cover),
  ].slice(0, leadCount);
  const showcaseBlocks = (layout.showcaseDesks || [])
    .map((deskId) => ({
      deskId,
      items: items
        .filter((s) => s.desk === deskId || s.categories?.includes(desks[deskId]))
        .slice(0, 3),
    }))
    .filter((block) => block.items.length > 0);
  return (
    <>
      <LayoutWidget name="ticker">
        <HeadlineStrip
          headlines={items.map(({ slug, title }) => ({ slug, title }))}
        />
      </LayoutWidget>
      <LayoutWidget name="breaking">
        <LayoutBreaking latest={latest} />
      </LayoutWidget>
      <HomeSections
        front={<div className="front">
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
          <LayoutTimeline items={items.slice(0, 8)} />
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
          <PicksFeed key={JSON.stringify(picks)} initial={picks} lead={lead.slug} limit={picksLimit} />
        </section>
      )}
      popular={popular.items.length > 0 && (
        <section className="popular">
          <Rule aside={<small className="latin">MOST POPULAR</small>}>
            <LayoutText field="popular" />
          </Rule>
          <PopularFeed key={JSON.stringify(popular)} initial={popular} limit={4} />
        </section>
      )}
      showcase={showcaseBlocks.length > 0 && (
        <div className="desk-showcases">
          {showcaseBlocks.map(({ deskId, items: deskItems }) => (
            <section className="desk-showcase" key={deskId}>
              <Rule
                aside={
                  <Link className="more" href={"/section/" + deskId}>
                    सभी {desks[deskId]} <ArrowRight size={15} />
                  </Link>
                }
              >
                {desks[deskId]}
              </Rule>
              <StoryList items={deskItems} slot="listing" />
            </section>
          ))}
        </div>
      )} />
    </>
  );
}
