import "server-only";
import { after } from "next/server";
import { revalidateTag } from "next/cache";
import { parseDocument, DomUtils } from "htmlparser2";
import sanitize from "sanitize-html";
import { db, rows } from "./store";
import { desks } from "@/app/news";

const endpoint = new URL("https://indiatodaymp.com/wp-json/wp/v2/posts");
endpoint.search = new URLSearchParams({
  per_page: "20",
  _embed: "wp:term,author",
  _fields: "id,status,date_gmt,modified_gmt,title,excerpt,content,link,jetpack_featured_media_url,_links,_embedded",
});
let pending;
let nextCheck = 0;

function plain(html = "") {
  return DomUtils.textContent(parseDocument(html)).trim();
}

async function refresh() {
  const response = await fetch(endpoint, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("WordPress returned " + response.status);
  const articles = await response.json();
  if (!Array.isArray(articles)) throw new Error("Invalid WordPress feed");
  const deletedRows = await rows("SELECT key FROM setup WHERE key LIKE 'deleted:%'");
  const deleted = new Set(deletedRows.map((row) => row.key.slice(8)));
  const statements = [];
  const save = `
    INSERT INTO posts(slug,data,status,created,updated,version) VALUES(?,?,'published',?,?,1)
    ON CONFLICT(slug) DO UPDATE SET data=excluded.data, created=excluded.created,
      updated=excluded.updated, version=posts.version+1
    WHERE json_extract(posts.data,'$.feedManaged')=1 AND excluded.updated >= posts.updated
      AND posts.data <> excluded.data
  `;
  for (const article of articles) {
    const created = Date.parse(article.date_gmt + "Z");
    const updated = Date.parse(article.modified_gmt + "Z");
    if (article.status !== "publish" || !Number.isSafeInteger(article.id) ||
        !Number.isFinite(created) || !Number.isFinite(updated) ||
        !article.title?.rendered || !article.link?.startsWith("https://indiatodaymp.com/")) continue;
    const slug = "itmp-" + article.id;
    if (deleted.has(slug)) continue;
    const categories = (article._embedded?.["wp:term"] || []).flat()
      .filter(term => term.taxonomy === "category").map(term => plain(term.name));
    const section = Object.entries(desks).find(([, label]) => categories.includes(label));
    const data = {
      title: plain(article.title.rendered),
      summary: plain(article.excerpt?.rendered),
      html: sanitize(article.content?.rendered || "", {
        allowedTags: ["p", "h2", "h3", "ul", "ol", "li", "blockquote", "strong", "em", "a", "br", "figure", "figcaption", "img"],
        allowedAttributes: { a: ["href"], img: ["src", "alt"] },
        allowedSchemes: ["https", "http"], allowProtocolRelative: false,
      }),
      categories,
      desk: section?.[0] || "mp",
      topic: categories.find(name => name !== section?.[1]) || "",
      cover: article.jetpack_featured_media_url?.startsWith("https://") ? article.jetpack_featured_media_url : "",
      author: plain(article._embedded?.author?.[0]?.name) || "इंडिया टुडे एमपी डेस्क",
      url: article.link, source: "इंडिया टुडे एमपी", feedManaged: true,
    };
    statements.push({ sql: save, args: [slug, JSON.stringify(data), created, updated] });
  }
  if (statements.length) {
    await (await db()).batch(statements, "write");
    try {
      revalidateTag("posts", "max");
    } catch {}
  }
}

export async function refreshPublisherFeed() {
  if (Date.now() < nextCheck) return;
  pending ??= refresh().then(() => {
    nextCheck = Date.now() + 5 * 60000;
  }).catch(error => {
    console.warn("India Today MP feed refresh failed:", error.message);
    nextCheck = Date.now() + 60000;
  }).finally(() => { pending = null; });
  await pending;
}

export function schedulePublisherFeedRefresh() {
  if (Date.now() < nextCheck) return;
  try {
    after(() => refreshPublisherFeed());
  } catch {
    void refreshPublisherFeed();
  }
}
