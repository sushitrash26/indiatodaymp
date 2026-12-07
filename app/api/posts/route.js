import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import sanitize from "sanitize-html";
import { signedIn } from "@/lib/auth";
import { db, post } from "@/lib/store";
import { limitedBody, sameOrigin } from "@/lib/http";
import { desks } from "@/app/news";
import { cleanFont, cleanHexColor } from "@/lib/story-fonts";
const isAsset = (url) =>
  typeof url === "string" &&
  (/^\/media\/[a-f0-9-]{36}$/.test(url) ||
    /^\/photos\/[a-z]+\.webp$/.test(url));
export async function POST(req) {
  if (!(await signedIn()) || !sameOrigin(req))
    return new Response(null, { status: 403 });
  let input;
  try {
    input = JSON.parse((await limitedBody(req, 1000000)).toString());
  } catch {
    return Response.json(
      { error: "Invalid or oversized story." },
      { status: 400 },
    );
  }
  if (!input || typeof input !== "object")
    return new Response(null, { status: 400 });
  const old =
    input.slug && typeof input.slug === "string"
      ? await post(input.slug, true)
      : null;
  if (input.slug && !old) return new Response(null, { status: 404 });
  const data = { ...old };
  delete data.feedManaged;
  for (const [key, max] of Object.entries({
    title: 240,
    summary: 900,
    topic: 80,
    author: 100,
    alt: 240,
    credit: 240,
  })) {
    data[key] = String(input[key] ?? "")
      .trim()
      .slice(0, max);
  }
  if (
    !data.title ||
    !Object.hasOwn(desks, input.desk) ||
    !["published", "draft"].includes(input.status)
  )
    return Response.json(
      { error: "Add a headline and select a desk." },
      { status: 422 },
    );
  data.frame = ["top", "contain"].includes(input.frame)
    ? input.frame
    : "center";
  data.desk = input.desk;
  data.cover = (isAsset(input.cover) || (old?.cover && input.cover === old.cover)) ? input.cover : "";
  data.featured = !!input.featured;
  data.titleFont = cleanFont(input.titleFont);
  data.titleColor = cleanHexColor(input.titleColor);
  data.titleItalic = !!input.titleItalic;
  data.summaryFont = cleanFont(input.summaryFont);
  data.summaryColor = cleanHexColor(input.summaryColor);
  data.summaryBold = !!input.summaryBold;
  data.summaryItalic = !!input.summaryItalic;
  if (data.cover !== old?.cover) delete data.file;
  data.html = sanitize(String(input.html || ""), {
    allowedTags: [
      "p",
      "br",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "blockquote",
      "strong",
      "em",
      "u",
      "s",
      "a",
      "span",
      "img",
      "video",
      "hr",
      "code",
      "pre",
    ],
    allowedAttributes: {
      a: ["href"],
      span: ["style"],
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
      blockquote: ["style"],
      img: ["src", "alt", "data-align", "style"],
      video: ["src", "controls", "preload"],
    },
    allowedSchemes: ["https", "http", "mailto"],
    allowProtocolRelative: false,
    allowedStyles: {
      span: {
        color: [/^#[a-f\d]{3,8}$/i, /^rgb\([\d, ]+\)$/],
        "font-family": [
          /^(Hind|['"]?Noto Sans Devanagari['"]?|['"]?Noto Serif Devanagari['"]?|['"]?Tiro Devanagari Hindi['"]?|Mukta|Karma|['"]?Rozha One['"]?|Kalam|Georgia|Arial)$/i,
        ],
      },
      img: { width: [/^\d{1,3}%$/, /^\d{2,4}px$/] },
      p: { "text-align": [/^(left|center|right|justify)$/] },
      h2: { "text-align": [/^(left|center|right|justify)$/] },
      h3: { "text-align": [/^(left|center|right|justify)$/] },
      blockquote: { "text-align": [/^(left|center|right|justify)$/] },
    },
    exclusiveFilter: (frame) =>
      ["img", "video"].includes(frame.tag) && !isAsset(frame.attribs.src),
  });
  if (
    input.status === "published" &&
    !sanitize(data.html, { allowedTags: [] }).trim() &&
    !/<(img|video) /.test(data.html)
  )
    return Response.json(
      { error: "Add text, a photograph or video before publishing." },
      { status: 422 },
    );
  const slug = old?.slug || randomUUID(),
    now = Date.now(),
    client = await db();
  const created =
    !old || (old.status === "draft" && input.status === "published")
      ? now
      : old.created;
  const tx = await client.transaction("write");
  try {
    if (old) {
      const changed = await tx.execute({ sql: "UPDATE posts SET data=?,status=?,created=?,updated=?,version=version+1 WHERE slug=? AND version=?", args: [JSON.stringify(data),
          input.status,
          created,
          now,
          slug,
          Number(input.version)] });
      if (!changed.rowsAffected) {
        await tx.rollback();
        return Response.json(
          {
            error:
              "Another edit was saved. Reload this post before saving again.",
          },
          { status: 409 },
        );
      }
    } else
      await tx.execute({ sql: "INSERT INTO posts VALUES(?,?,?,?,?,1)", args: [slug, JSON.stringify(data), input.status, created, now] });
    if (data.featured && input.status === "published")
      await tx.execute({ sql: "UPDATE posts SET data=json_set(data,'$.featured',json('false')),version=version+1 WHERE slug<>? AND status='published' AND json_extract(data,'$.featured')=1", args: [slug] });
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
  revalidateTag("posts", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/updates");
  revalidatePath("/search");
  return Response.json({
    slug,
    version: (old?.version ?? 0) + 1,
    status: input.status,
  });
}

export async function DELETE(req) {
  if (!(await signedIn()) || !sameOrigin(req))
    return new Response(null, { status: 403 });
  let input;
  try {
    input = JSON.parse((await limitedBody(req, 4096)).toString());
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const slug = typeof input?.slug === "string" ? input.slug.trim() : "";
  if (!slug) return Response.json({ error: "Missing story slug." }, { status: 400 });
  const existing = await post(slug, true);
  if (!existing) return Response.json({ error: "Story not found." }, { status: 404 });

  const client = await db();
  const tx = await client.transaction("write");
  try {
    await tx.execute({ sql: "DELETE FROM posts WHERE slug=?", args: [slug] });
    if (existing.feedManaged || slug.startsWith("itmp-")) {
      await tx.execute({
        sql: "INSERT OR IGNORE INTO setup VALUES(?)",
        args: ["deleted:" + slug],
      });
    }
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }

  revalidateTag("posts", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/updates");
  revalidatePath("/search");
  return Response.json({ deleted: true, slug });
}
