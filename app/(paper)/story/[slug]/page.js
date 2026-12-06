import { refreshPublisherFeed } from "@/lib/publisher-feed";
import Link from "next/link";
import { notFound } from "next/navigation";
import { post, posts } from "@/lib/store";
import { desks } from "@/app/news";
import { Rule, StoryList, stamp, hour } from "@/app/components";
import Share from "@/app/share";
import { headers } from "next/headers";
async function read(params) {
  await refreshPublisherFeed();
  return (await post((await params).slug)) ?? notFound();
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
  const s = await read(params),
    others = (await posts())
      .filter((a) => a.slug !== s.slug)
      .sort((a, b) => Number(b.desk === s.desk) - Number(a.desk === s.desk));
  return (
    <article className="reading">
      <div className="crumb">
        <Link href="/">मुखपृष्ठ</Link> ／{" "}
        <Link href={"/section/" + s.desk}>{desks[s.desk]}</Link>
      </div>
      <span className="category">{s.topic || desks[s.desk]}</span>
      <h1>{s.title}</h1>
      <p className="dek">{s.summary}</p>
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
      {others.length > 0 && (
        <section className="related">
          <Rule>आगे पढ़ें</Rule>
          <StoryList items={others.slice(0, 2)} slot="related" />
        </section>
      )}
    </article>
  );
}
