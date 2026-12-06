import { randomUUID } from "node:crypto";
import { signedIn } from "@/lib/auth";
import { limitedBody, sameOrigin } from "@/lib/http";
import { execute } from "@/lib/store";
function detect(b) {
  if (b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a")
    return "image/png";
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  if (
    b.toString("ascii", 4, 8) === "ftyp" &&
    /^(isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(b.toString("ascii", 8, 12))
  )
    return "video/mp4";
  if (
    b.subarray(0, 4).toString("hex") === "1a45dfa3" &&
    b.subarray(0, 512).includes(Buffer.from("webm"))
  )
    return "video/webm";
}
export async function POST(req) {
  if (!(await signedIn()) || !sameOrigin(req))
    return new Response(null, { status: 403 });
  let bytes;
  try {
    bytes = await limitedBody(req, 32 * 1024 * 1024);
  } catch {
    return Response.json(
      { error: "Maximum upload is 32 MB." },
      { status: 413 },
    );
  }
  const type = detect(bytes);
  if (!type)
    return Response.json(
      { error: "Choose JPEG, PNG, WebP, MP4 or WebM." },
      { status: 415 },
    );
  const id = randomUUID();
  await execute("INSERT INTO media VALUES(?,?,?)", id, type, bytes);
  return Response.json({ url: "/media/" + id, type });
}
