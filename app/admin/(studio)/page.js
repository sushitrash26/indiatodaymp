import { requireEditor } from "@/lib/auth";
import Link from "next/link";
import { posts } from "@/lib/store";
import { desks } from "@/app/news";
import { Plus, ArrowUpRight, FilePenLine } from "lucide-react";
import { stamp } from "@/app/components";
import DeleteStoryButton from "./delete-button";
export default async function Desk({ searchParams }) {
  await requireEditor();
  const all = await posts(true),
    filter = (await searchParams).status;
  const items = all.filter(
    (s) => !["draft", "published"].includes(filter) || s.status === filter,
  );
  return (
    <>
      <div className="workspace-head">
        <div>
          <span className="studio-label">PUBLISHING</span>
          <h1>Story desk</h1>
        </div>
        <Link className="action" href="/admin/editor">
          <Plus size={17} />
          New story
        </Link>
      </div>
      <div className="tabs">
        {[
          ["", "All stories", all.length],
          ["draft", "Drafts", all.filter((s) => s.status === "draft").length],
          [
            "published",
            "Published",
            all.filter((s) => s.status === "published").length,
          ],
        ].map(([id, label, n]) => (
          <Link
            className={(filter || "") === id ? "selected" : ""}
            key={id}
            href={id ? "/admin?status=" + id : "/admin"}
          >
            {label} <small>{n}</small>
          </Link>
        ))}
      </div>
      <div className="post-table">
        {items.map((s) => (
          <div className="post-row" key={s.slug}>
            <Link className="row-title" href={"/admin/editor?id=" + s.slug}>
              {s.cover ? (
                <img src={s.cover} alt="" />
              ) : (
                <FilePenLine size={22} />
              )}
              <span>
                <small>{desks[s.desk]}</small>
                <strong>{s.title}</strong>
              </span>
            </Link>
            <span className={"status " + s.status}>{s.status}</span>
            <small>{stamp(s.updated)}</small>
            <div className="row-actions">
              <Link aria-label="Edit story" href={"/admin/editor?id=" + s.slug}>
                <ArrowUpRight size={17} />
              </Link>
              <DeleteStoryButton slug={s.slug} title={s.title} compact />
            </div>
          </div>
        ))}
        {!items.length && <p>No stories in this view.</p>}
      </div>
    </>
  );
}
