import { requireEditor } from "@/lib/auth";
import Link from "next/link";
import { db, posts } from "@/lib/store";
import { Eye, MousePointer2, Share2, BookOpen } from "lucide-react";
const ratio = (clicks, views) =>
  views ? ((100 * clicks) / views).toFixed(1) + "%" : "—";
export default async function Analytics({ searchParams }) {
  await requireEditor();
  const params = await searchParams,
    days = [1, 7, 30].includes(Number(params.days)) ? Number(params.days) : 7;
  const start = Date.now() - days * 86400000,
    sql = db();
  const totals = sql
    .prepare(
      "SELECT count(*) FILTER(WHERE type='view') views,count(*) FILTER(WHERE type='click' AND slot IN ('whatsapp','copy-link')) shares,count(*) FILTER(WHERE type='read15') reads,count(*) FILTER(WHERE type='click') clicks FROM events WHERE at>=?",
    )
    .get(start);
  const elements = sql
    .prepare(
      "SELECT page,slot,target,sum(type='click') clicks,sum(type='impression') impressions FROM events WHERE at>=? AND type IN ('click','impression') GROUP BY page,slot,target ORDER BY clicks DESC,impressions DESC",
    )
    .all(start);
  const buckets = days === 1 ? 24 : days,
    interval = (days * 86400000) / buckets;
  const traffic = sql
    .prepare(
      "SELECT CAST((at-?)/? AS INTEGER) bucket,count(*) n FROM events WHERE type='view' AND at>=? GROUP BY bucket",
    )
    .all(start, interval, start);
  const counts = Array.from(
    { length: buckets },
    (_, i) => traffic.find((row) => row.bucket === i)?.n || 0,
  );
  const peak = Math.max(1, ...counts);
  const bucketLabel = (i) =>
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(start + i * interval);
  const channels = sql
    .prepare(
      "SELECT source,count(*) n FROM events WHERE type='view' AND at>=? GROUP BY source ORDER BY n DESC",
    )
    .all(start);
  const articles = sql
    .prepare(
      "SELECT page,sum(type='view') n,sum(type='read15') reads FROM events WHERE page LIKE '/story/%' AND at>=? GROUP BY page HAVING n>0 ORDER BY n DESC",
    )
    .all(start);
  const all = posts(true),
    titles = new Map(all.map((s) => [s.slug, s.title]));
  return (
    <>
      <div className="workspace-head">
        <div>
          <span className="studio-label">AUDIENCE</span>
          <h1>Reader analytics</h1>
        </div>
        <div className="ranges">
          {[1, 7, 30].map((n) => (
            <Link
              key={n}
              className={n === days ? "selected" : ""}
              href={"?days=" + n}
            >
              {n === 1 ? "24h" : n + "d"}
            </Link>
          ))}
        </div>
      </div>
      <div className="metrics">
        {[
          ["Page views", totals.views, Eye],
          ["Element clicks", totals.clicks, MousePointer2],
          ["Share actions", totals.shares, Share2],
          ["15-second reads", totals.reads, BookOpen],
        ].map(([label, n, Icon]) => (
          <div key={label}>
            <Icon size={18} />
            <strong>{n.toLocaleString()}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <section className="report traffic">
        <h2>Page views over time</h2>
        <div className="bars">
          {counts.map((n, i) => (
            <div
              key={i}
              tabIndex="0"
              aria-label={bucketLabel(i) + ": " + n + " views"}
            >
              <i style={{ height: Math.max(1, (n / peak) * 100) + "%" }} />
              <span>
                {bucketLabel(i)} IST · {n} views
              </span>
            </div>
          ))}
        </div>
        <div className="bar-axis">
          <small>{bucketLabel(0)} IST</small>
          <small>
            {days === 1 ? "Hourly" : "Daily"} ·{" "}
            {days === 1 ? "24 hours" : days + " days"}
          </small>
        </div>
      </section>
      <div className="reports">
        <section>
          <h2>Traffic sources</h2>
          {channels.length ? (
            channels.map((c) => (
              <div className="channel" key={c.source}>
                <span>{c.source}</span>
                <b>{c.n}</b>
                <i style={{ width: (c.n / totals.views) * 100 + "%" }} />
              </div>
            ))
          ) : (
            <p>Sources appear after a reader opens the publication.</p>
          )}
        </section>
        <section>
          <h2>Article readership</h2>
          {articles.length ? (
            articles.map((a) => (
              <p className="article-stat" key={a.page}>
                <Link href={a.page}>
                  {titles.get(a.page.slice(7)) || a.page}
                </Link>
                <small>
                  {a.n} views · {a.reads} visible for 15s
                </small>
              </p>
            ))
          ) : (
            <p>Article views and reading time will appear here.</p>
          )}
        </section>
      </div>
      <section className="report">
        <h2>Element performance</h2>
        <p>
          CTR is the share of measured exposures that received a click. Each
          placement counts once per page visit when at least half visible, or
          when activated.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Placement / page",
                  "Story",
                  "Exposures",
                  "Clicks",
                  "CTR",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {elements.map((e) => (
                <tr key={[e.page, e.slot, e.target].join(":")}>
                  <td>
                    {e.slot}
                    <small>{e.page}</small>
                  </td>
                  <td>{titles.get(e.target) || e.target}</td>
                  <td>{e.impressions}</td>
                  <td>{e.clicks}</td>
                  <td>{ratio(e.clicks, e.impressions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!elements.length && <p>No measured placements in this period.</p>}
      </section>
    </>
  );
}
