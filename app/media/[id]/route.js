import { db } from "@/lib/store";
export async function GET(req, { params }) {
  const { id } = await params,
    sql = db();
  const item = sql
    .prepare("SELECT type,length(bytes) size FROM media WHERE id=?")
    .get(id);
  if (!item) return new Response(null, { status: 404 });
  const headers = {
    "Content-Type": item.type,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public,max-age=31536000,immutable",
  };
  const range = req.headers.get("range");
  let start = 0,
    end = item.size - 1;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!m || (!m[1] && !m[2])) return new Response(null, { status: 416 });
    if (!m[1]) start = Math.max(0, item.size - Number(m[2]));
    else {
      start = Number(m[1]);
      if (m[2]) end = Math.min(end, Number(m[2]));
    }
    if (start > end)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + item.size },
      });
    headers["Content-Range"] = `bytes ${start}-${end}/${item.size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  return new Response(
    sql
      .prepare("SELECT substr(bytes,?,?) AS data FROM media WHERE id=?")
      .get(start + 1, end - start + 1, id).data,
    { status: range ? 206 : 200, headers },
  );
}
