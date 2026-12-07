import { refreshPublisherFeed, schedulePublisherFeedRefresh } from "@/lib/publisher-feed";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPost, post, relatedPage } from "@/lib/store";
import { desks } from "@/app/news";
import { Rule, stamp, hour } from "@/app/components";
import Share from "@/app/share";
import { headers } from "next/headers";
import { buildTextStyle } from "@/lib/story-fonts";
import RelatedFeed from "./related-feed";
async function read(params) {
  const { slug } = await params;
  let story = await post(slug);
  if (!story && slug.startsWith("itmp-")) {
    await refreshPublisherFeed();
    story = await fetchPost(slug);
  } else {
    schedulePublisherFeedRefresh();
  }
  return story ?? notFound();
}
async function articleUrl(slug) {
  const h = await headers();
  const host = h.get("host") || "localhost:3000";
  const forwarded = h.get("x-forwarded-proto")?.split(",")[0].trim();
  const protocol = forwarded === "https" || forwarded === "http"
    ? forwarded
    : /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host) ? "http" : "https";
  return new URL("/story/" + encodeURIComponent(slug), process.env.SITE_URL || protocol + "://" + host).href;
}
export async function generateMetadata({ params }) {
  const s = await read(params);
  const url = await articleUrl(s.slug);
  const images = [{
    url: new URL(s.cover || "/india-today-mp.png", url).href,
    alt: s.cover ? (s.alt || s.title) : "इंडिया टुडे एमपी",
  }];
  return {
    title: s.title,
    description: s.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "hi_IN",
      siteName: "इंडिया टुडे एमपी",
      url,
      title: s.title,
      description: s.summary,
      images,
      publishedTime: new Date(s.created).toISOString(),
    },
    twitter: {
      card: "summary_large_image",
      title: s.title,
      description: s.summary,
      images,
    },
  };
}
export default async function Story({ params }) {
  const s = await read(params);
  const related = await relatedPage(s.slug, s.desk, null, 4);
  return (
    <article className="reading">
      <div className="crumb">
        <Link href="/">मुखपृष्ठ</Link> ／{" "}
        <Link href={"/section/" + s.desk}>{desks[s.desk]}</Link>
      </div>
      <span className="category">{s.topic || desks[s.desk]}</span>
      <h1
        style={buildTextStyle({
          font: s.titleFont,
          color: s.titleColor,
          italic: s.titleItalic,
        })}
      >
        {s.title}
      </h1>
      <p
        className="dek"
        style={buildTextStyle({
          font: s.summaryFont,
          color: s.summaryColor,
          bold: s.summaryBold,
          italic: s.summaryItalic,
        })}
      >
        {s.summary}
      </p>
      <div className="byline">
        <span>
          <strong>{s.author || "इंडिया टुडे एमपी डेस्क"}</strong>
          <br />
          {stamp(s.created)} · {hour(s.created)} IST
        </span>
        <Share slug={s.slug} title={s.title} canonical={await articleUrl(s.slug)} />
      </div>
      {s.cover && (
        <figure>
          <img src={s.cover} alt={s.alt || ""} />
          <figcaption>
            {s.alt}{" "}
            {s.file ? (
              <a
                href={
                  "https://commons.wikimedia.org/wiki/File:" +
                  encodeURIComponent(s.file)
                }
              >
                {s.credit} ↗
              </a>
            ) : (
              s.credit
            )}
          </figcaption>
        </figure>
      )}
      <div className="prose" dangerouslySetInnerHTML={{ __html: s.html }} />
      {s.url && (
        <a className="more" href={s.url}>
          मूल रिपोर्ट · {s.source} ↗
        </a>
      )}
      {related.items.length > 0 && (
        <section className="related">
          <Rule>आगे पढ़ें</Rule>
          <RelatedFeed key={s.slug} initial={related} exclude={s.slug} desk={s.desk} limit={4} />
        </section>
      )}
    </article>
  );
}
