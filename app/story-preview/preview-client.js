"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { desks } from "@/app/news";
import { Cover, Rule, stamp, hour } from "@/app/components";
import Share from "@/app/share";
import { buildTextStyle } from "@/lib/story-fonts";

const emptyStory = {
  slug: "preview-story",
  title: "",
  summary: "",
  desk: "india",
  topic: "",
  author: "इंडिया टुडे एमपी डेस्क",
  alt: "",
  credit: "",
  cover: "",
  frame: "center",
  html: "<p></p>",
  created: 0,
};

function hasBodyContent(html) {
  if (!html) return false;
  if (/<(img|video)\b/i.test(html)) return true;
  return html.replace(/<[^>]*>/g, "").trim().length > 0;
}

export default function StoryPreview() {
  const [story, setStory] = useState(emptyStory);
  const [tab, setTab] = useState("article");
  const [origin, setOrigin] = useState("https://indiatodaymp.com");
  const [now, setNow] = useState(0);

  useEffect(() => {
    setOrigin(window.location.origin);
    setNow(Date.now());
    if (window.parent === window) return;
    function receive(event) {
      if (event.origin !== location.origin || event.source !== parent) return;
      if (event.data?.type === "story-draft" && event.data.story) {
        setStory((prev) => ({
          ...emptyStory,
          created: prev.created,
          ...event.data.story,
        }));
        if (event.data.tab === "article" || event.data.tab === "cards") {
          setTab(event.data.tab);
        }
      }
    }
    function select(event) {
      const field = event.target.closest("[data-story-field]")?.dataset.storyField;
      if (event.target.closest("a, button")) event.preventDefault();
      if (field) {
        parent.postMessage({ type: "story-select", field }, location.origin);
      }
    }
    window.addEventListener("message", receive);
    document.addEventListener("click", select, true);
    parent.postMessage({ type: "story-preview-ready" }, location.origin);
    return () => {
      window.removeEventListener("message", receive);
      document.removeEventListener("click", select, true);
    };
  }, []);

  const deskLabel = desks[story.desk] || desks.india;
  const titleText = story.title?.trim() || "यहाँ आपकी खबर की सुर्ख़ी दिखाई देगी";
  const summaryText =
    story.summary?.trim() ||
    "यहाँ खबर का संक्षिप्त सारांश (Summary) दिखेगा ताकि आप पढ़कर लेआउट और लंबाई जांच सकें।";
  const authorText = story.author?.trim() || "इंडिया टुडे एमपी डेस्क";
  const timestamp = story.created || now;
  const canonical = new URL("/story/" + encodeURIComponent(story.slug || "preview"), origin).href;

  if (tab === "cards") {
    const cardStory = {
      ...story,
      title: titleText,
      summary: summaryText,
    };
    return (
      <div className="story-preview-cards">
        <section>
          <Rule aside={<small className="latin">FRONT PAGE LEAD</small>}>
            मुखपृष्ठ लीड ({story.frame || "center"})
          </Rule>
          <div className={"lead " + (!story.cover ? "text-only" : "")}>
            {story.cover && (
              <div className="lead-photo" data-story-field="cover">
                <Cover story={cardStory} />
              </div>
            )}
            <div className="lead-type">
              <span className="lead-tag" data-story-field="desk">
                {deskLabel} <i /> {story.topic}
              </span>
              <h1 data-story-field="title">{titleText}</h1>
              <p data-story-field="summary">{summaryText}</p>
              <div className="lead-bottom">
                <span data-story-field="author">
                  {authorText} {timestamp ? <><b>·</b> {stamp(timestamp)}</> : null}
                </span>
                <span className="round-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="picks">
          <Rule aside={<small className="latin">EDITOR’S PICK CARD</small>}>
            कार्ड प्रीव्यू
          </Rule>
          <div className="cards">
            <a href="#preview" onClick={(e) => e.preventDefault()}>
              {story.cover && <Cover story={cardStory} data-story-field="cover" />}
              <div className="card-meta" data-story-field="desk">
                <span>{deskLabel}</span>
                {story.topic}
              </div>
              <h3 data-story-field="title">{titleText}</h3>
            </a>
          </div>
        </section>

        <section>
          <Rule aside={<small className="latin">SECTION / SEARCH ROW</small>}>
            सूची प्रीव्यू
          </Rule>
          <div className="story-list">
            <a href="#preview" onClick={(e) => e.preventDefault()}>
              {story.cover && <Cover story={cardStory} data-story-field="cover" />}
              <div>
                <small className="category" data-story-field="desk">
                  {deskLabel} ／ {story.topic}
                </small>
                <h2 data-story-field="title">{titleText}</h2>
                <p data-story-field="summary">{summaryText}</p>
              </div>
              <ArrowUpRight size={20} />
            </a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <article className="reading story-preview">
      <div className="crumb" data-story-field="desk">
        <a href="#home">मुखपृष्ठ</a> ／ <a href="#desk">{deskLabel}</a>
      </div>
      <span className="category" data-story-field="desk">
        {story.topic || deskLabel}
      </span>
      <h1
        data-story-field="title"
        className={!story.title?.trim() ? "preview-placeholder" : undefined}
        style={buildTextStyle({
          font: story.titleFont,
          color: story.titleColor,
          italic: story.titleItalic,
        })}
      >
        {titleText}
      </h1>
      <p
        className={"dek" + (!story.summary?.trim() ? " preview-placeholder" : "")}
        data-story-field="summary"
        style={buildTextStyle({
          font: story.summaryFont,
          color: story.summaryColor,
          bold: story.summaryBold,
          italic: story.summaryItalic,
        })}
      >
        {summaryText}
      </p>
      <div className="byline">
        <span data-story-field="author">
          <strong>{authorText}</strong>
          <br />
          {timestamp ? `${stamp(timestamp)} · ${hour(timestamp)} IST` : "—"}
        </span>
        <Share slug={story.slug || "preview"} title={titleText} canonical={canonical} />
      </div>
      {story.cover && (
        <figure data-story-field="cover">
          <img src={story.cover} alt={story.alt || ""} />
          {(story.alt || story.credit) && (
            <figcaption data-story-field="alt">
              {story.alt} {story.credit}
            </figcaption>
          )}
        </figure>
      )}
      {hasBodyContent(story.html) ? (
        <div
          className="prose"
          data-story-field="html"
          dangerouslySetInnerHTML={{ __html: story.html }}
        />
      ) : (
        <div className="prose preview-placeholder" data-story-field="html">
          <p>यहाँ आपकी खबर का मुख्य विवरण (Story body) लाइव दिखाई देगा…</p>
        </div>
      )}
    </article>
  );
}
