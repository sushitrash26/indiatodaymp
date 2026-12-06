import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { stories } from "@/app/news";

let connection;
export function db() {
  if (connection) return connection;
  const dir = process.env.NEWSROOM_DIR || path.join(process.cwd(), ".newsroom");
  mkdirSync(dir, { recursive: true });
  const sql = new DatabaseSync(path.join(dir, "news.sqlite"));
  sql.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS posts(slug TEXT PRIMARY KEY,data TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expires INTEGER);
 CREATE TABLE IF NOT EXISTS attempts(at INTEGER);
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,type TEXT,bytes BLOB);
 CREATE TABLE IF NOT EXISTS events(view TEXT,type TEXT,page TEXT,slot TEXT,target TEXT,source TEXT,at INTEGER,PRIMARY KEY(view,type,slot,target));
 CREATE INDEX IF NOT EXISTS events_date ON events(at);
 CREATE TABLE IF NOT EXISTS setup(key TEXT PRIMARY KEY);
 BEGIN IMMEDIATE;`);
  try {
    if (!sql.prepare("SELECT key FROM setup WHERE key='edition'").get()) {
      const insert = sql.prepare(
        "INSERT INTO posts VALUES(?,?, 'published',?,?,1)",
      );
      for (const [i, s] of stories.entries()) {
        const date = Date.parse(
          "2026-12-03T" + (s.time || "10:00") + ":00+05:30",
        );
        const data = {
          ...s,
          cover: s.photo ? "/photos/" + s.photo + ".webp" : "",
          author: "इंडिया टुडे एमपी डेस्क",
          html: "<p>" + s.body + "</p>",
          featured: i === 0,
          topic: s.topic,
        };
        insert.run(s.slug, JSON.stringify(data), date, date);
      }
      sql.prepare("INSERT INTO setup VALUES('edition')").run();
    }
    sql.exec("COMMIT");
  } catch (e) {
    sql.exec("ROLLBACK");
    sql.close();
    throw e;
  }
  connection = sql;
  return sql;
}
function unpack(row) {
  if (!row) return null;
  const { data, ...meta } = row;
  const story = { ...JSON.parse(data), ...meta };
  if (story.author === "जनपत्र डेस्क") story.author = "इंडिया टुडे एमपी डेस्क";
  return story;
}
export function posts(all = false) {
  return db()
    .prepare(
      "SELECT * FROM posts " +
        (all ? "" : "WHERE status='published'") +
        " ORDER BY created DESC,slug",
    )
    .all()
    .map(unpack);
}
export function post(slug, all = false) {
  return unpack(
    db()
      .prepare(
        "SELECT * FROM posts WHERE slug=? " +
          (all ? "" : "AND status='published'"),
      )
      .get(slug),
  );
}
export function mostRead() {
  return db()
    .prepare(
      `SELECT p.*,count(*) AS views FROM events e JOIN posts p ON e.page='/story/'||p.slug
 WHERE e.type='view' AND e.at>=? AND p.status='published' GROUP BY p.slug ORDER BY views DESC,p.created DESC LIMIT 5`,
    )
    .all(Date.now() - 86400000)
    .map(unpack);
}

export function picksPage(lead, after = null) {
  const limit = 3;
  const rows = db().prepare(`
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
  `).all(lead, ...(after || [-1, 0, '']), limit + 1);
  const items = rows.slice(0, limit).map(row => ({ ...row }));
  const last = items.at(-1);
  const next = rows.length > limit ? [last.coverRank, -last.created, last.slug] : null;
  return { items, next };
}
