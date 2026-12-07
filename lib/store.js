import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@libsql/client";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { stories } from "@/app/news";

let connection;

async function openDatabase() {
  let url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL || process.env.TURSO_AUTH_TOKEN) {
      throw new Error("Connect the Turso database to this project and set TURSO_DATABASE_URL.");
    }
    const dir = process.env.NEWSROOM_DIR || path.join(process.cwd(), ".newsroom");
    mkdirSync(dir, { recursive: true });
    url = pathToFileURL(path.resolve(dir, "news.sqlite")).href;
  }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  const schema = [
    "CREATE TABLE IF NOT EXISTS publication_layout(id INTEGER PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS posts(slug TEXT PRIMARY KEY,data TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 1)",
    "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expires INTEGER)",
    "CREATE TABLE IF NOT EXISTS attempts(at INTEGER)",
    "CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,type TEXT,bytes BLOB)",
    "CREATE TABLE IF NOT EXISTS events(view TEXT,type TEXT,page TEXT,slot TEXT,target TEXT,source TEXT,at INTEGER,PRIMARY KEY(view,type,slot,target))",
    "CREATE INDEX IF NOT EXISTS events_date ON events(at)",
    "CREATE TABLE IF NOT EXISTS setup(key TEXT PRIMARY KEY)",
  ];
  try {
    const insert = stories.map((story, i) => {
      const date = Date.parse("2026-12-03T" + (story.time || "10:00") + ":00+05:30");
      const data = {
        ...story,
        cover: story.photo ? "/photos/" + story.photo + ".webp" : "",
        author: "इंडिया टुडे एमपी डेस्क",
        html: "<p>" + story.body + "</p>",
        featured: i === 0,
      };
      return {
        sql: "INSERT OR IGNORE INTO posts SELECT ?,?,'published',?,?,1 WHERE NOT EXISTS (SELECT 1 FROM setup WHERE key='edition')",
        args: [story.slug, JSON.stringify(data), date, date],
      };
    });
    await client.batch([...schema, ...insert, "INSERT OR IGNORE INTO setup VALUES('edition')"], "write");
    return client;
  } catch (error) {
    client.close();
    throw error;
  }
}

export function db() {
  connection ??= openDatabase().catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

export async function execute(sql, ...args) {
  return (await db()).execute({ sql, args });
}

export async function rows(sql, ...args) {
  return (await execute(sql, ...args)).rows;
}

export async function first(sql, ...args) {
  return (await rows(sql, ...args))[0];
}

function unpack(row) {
  if (!row) return null;
  const { data, ...meta } = row;
  const story = { ...JSON.parse(data), ...meta };
  if (story.author === "जनपत्र डेस्क") story.author = "इंडिया टुडे एमपी डेस्क";
  return story;
}
const cachedPublishedPosts = unstable_cache(
  async () => {
    const result = await rows(
      "SELECT slug, json_remove(data, '$.html') AS data, status, created, updated, version FROM posts WHERE status='published' ORDER BY created DESC,slug",
    );
    return result.map(unpack);
  },
  ["published-posts"],
  { tags: ["posts"], revalidate: 60 },
);

export const posts = cache(async (all = false) => {
  if (!all) return cachedPublishedPosts();
  const result = await rows(
    "SELECT slug, json_remove(data, '$.html') AS data, status, created, updated, version FROM posts ORDER BY created DESC,slug",
  );
  return result.map(unpack);
});
export async function fetchPost(slug, all = false) {
  return unpack(
    await first(
      "SELECT * FROM posts WHERE slug=? " +
        (all ? "" : "AND status='published'"),
      slug,
    ),
  );
}
const cachedPublishedPost = unstable_cache(
  async (slug) => fetchPost(slug, false),
  ["published-post"],
  { tags: ["posts"], revalidate: 60 },
);
export const post = cache(async (slug, all = false) =>
  all ? fetchPost(slug, true) : cachedPublishedPost(slug),
);

const cachedTopBriefing = unstable_cache(
  async (limit = 5) => {
    const result = await rows(
      `
      SELECT
        slug,
        version,
        json_extract(data, '$.title') AS title,
        json_extract(data, '$.summary') AS summary,
        json_extract(data, '$.desk') AS desk,
        COALESCE(json_extract(data, '$.featured'), 0) AS featured,
        COALESCE(json_extract(data, '$.feedManaged'), 0) AS feedManaged,
        CASE WHEN slug = COALESCE((SELECT json_extract(data, '$.pinnedLeadSlug') FROM publication_layout WHERE id=1), '') THEN 0 ELSE 1 END AS pinRank
      FROM posts
      WHERE status = 'published'
      ORDER BY
        pinRank,
        CASE WHEN COALESCE(json_extract(data, '$.featured'), 0) = 1 THEN 0 ELSE 1 END,
        created DESC,
        slug
      LIMIT ?
    `,
      limit + 2,
    );
    const items = result.map((r) => ({ ...r }));
    if (!items.length) return [];
    const pinned = items.find((s) => s.pinRank === 0);
    const featured = items.find((s) => s.featured);
    const demoLead = featured?.slug === "delimitation-debate" && featured.version === 1;
    const lead =
      pinned ||
      (demoLead ? items.find((s) => s.feedManaged) || featured : featured || items[0]);
    const ordered = lead ? [lead, ...items.filter((s) => s.slug !== lead.slug)] : items;
    return ordered.slice(0, limit).map(({ slug, title, summary, desk }) => ({
      slug,
      title,
      summary: summary || "",
      desk,
    }));
  },
  ["top-briefing"],
  { tags: ["posts", "layout"], revalidate: 60 },
);

export const topBriefingStories = cache(async (limit = 5) => cachedTopBriefing(limit));
export async function mostRead() {
  const result = await rows(`SELECT p.*,count(*) AS views FROM events e JOIN posts p ON e.page='/story/'||p.slug
 WHERE e.type='view' AND e.at>=? AND p.status='published' GROUP BY p.slug ORDER BY views DESC,p.created DESC LIMIT 5`,
    Date.now() - 86400000);
  return result.map(unpack);
}

export async function picksPage(lead, after = null, perPage = 3) {
  const limit = [3, 6, 9].includes(Number(perPage)) ? Number(perPage) : 3;
  const result = await rows(`
    WITH cards AS (
      SELECT slug, created, data,
        CASE WHEN coalesce(json_extract(data, '$.cover'), '') <> '' THEN 0 ELSE 1 END AS coverRank
      FROM posts WHERE status = 'published' AND slug <> ?
    )
    SELECT slug, created, coverRank,
      json_extract(data, '$.title') AS title, json_extract(data, '$.desk') AS desk,
      json_extract(data, '$.topic') AS topic, json_extract(data, '$.cover') AS cover,
      json_extract(data, '$.frame') AS frame, json_extract(data, '$.alt') AS alt
    FROM cards WHERE (coverRank, -created, slug) > (?, ?, ?)
    ORDER BY coverRank, created DESC, slug LIMIT ?
  `, lead, ...(after || [-1, 0, '']), limit + 1);
  const items = result.slice(0, limit).map(row => ({ ...row }));
  const last = items.at(-1);
  const next = result.length > limit ? [last.coverRank, -last.created, last.slug] : null;
  return { items, next };
}

export async function popularPage(after = null, perPage = 4) {
  const limit = [4, 6, 8, 12].includes(Number(perPage)) ? Number(perPage) : 4;
  const since = Date.now() - 86400000;
  const cursorSql = after ? "WHERE (-views, -created, slug) > (?, ?, ?)" : "";
  const args = after ? [since, ...after, limit + 1] : [since, limit + 1];
  const result = await rows(
    `
    WITH ranked AS (
      SELECT
        p.slug,
        p.created,
        json_extract(p.data, '$.title') AS title,
        json_extract(p.data, '$.desk') AS desk,
        json_extract(p.data, '$.topic') AS topic,
        json_extract(p.data, '$.cover') AS cover,
        json_extract(p.data, '$.frame') AS frame,
        json_extract(p.data, '$.alt') AS alt,
        COALESCE(v.views, 0) AS views
      FROM posts p
      LEFT JOIN (
        SELECT page, COUNT(*) AS views
        FROM events
        WHERE type = 'view' AND at >= ?
        GROUP BY page
      ) v ON v.page = '/story/' || p.slug
      WHERE p.status = 'published'
    )
    SELECT slug, created, title, desk, topic, cover, frame, alt, views
    FROM ranked
    ${cursorSql}
    ORDER BY views DESC, created DESC, slug
    LIMIT ?
  `,
    ...args,
  );
  const items = result.slice(0, limit).map((row) => ({ ...row }));
  const last = items.at(-1);
  const next = result.length > limit ? [-last.views, -last.created, last.slug] : null;
  return { items, next };
}

const cachedRelatedPage = unstable_cache(
  async (excludeSlug, desk = "", after = null, perPage = 4) => {
    const limit = [2, 4, 6, 8].includes(Number(perPage)) ? Number(perPage) : 4;
    const result = await rows(
      `
      WITH cards AS (
        SELECT
          slug,
          created,
          CASE WHEN json_extract(data, '$.desk') = ? THEN 0 ELSE 1 END AS deskRank,
          json_extract(data, '$.title') AS title,
          json_extract(data, '$.summary') AS summary,
          json_extract(data, '$.desk') AS desk,
          json_extract(data, '$.topic') AS topic,
          json_extract(data, '$.cover') AS cover,
          json_extract(data, '$.frame') AS frame,
          json_extract(data, '$.alt') AS alt
        FROM posts
        WHERE status = 'published' AND slug <> ?
      )
      SELECT slug, created, deskRank, title, summary, desk, topic, cover, frame, alt
      FROM cards
      WHERE (deskRank, -created, slug) > (?, ?, ?)
      ORDER BY deskRank, created DESC, slug
      LIMIT ?
    `,
      desk,
      excludeSlug,
      ...(after || [-1, 0, ""]),
      limit + 1,
    );
    const items = result.slice(0, limit).map((row) => ({ ...row }));
    const last = items.at(-1);
    const next = result.length > limit ? [last.deskRank, -last.created, last.slug] : null;
    return { items, next };
  },
  ["related-page"],
  { tags: ["posts"], revalidate: 60 },
);

export async function relatedPage(excludeSlug, desk = "", after = null, perPage = 4) {
  return cachedRelatedPage(excludeSlug, desk, after, perPage);
}
