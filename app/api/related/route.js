import { relatedPage } from "@/lib/store";

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const exclude = query.get("exclude");
  const desk = query.get("desk") || "";
  let after;
  try {
    after = JSON.parse(query.get("after"));
  } catch {
    after = null;
  }
  if (
    !exclude ||
    !Array.isArray(after) ||
    after.length !== 3 ||
    ![0, 1].includes(after[0]) ||
    !Number.isSafeInteger(after[1]) ||
    typeof after[2] !== "string"
  ) {
    return Response.json({ error: "Invalid page cursor" }, { status: 400 });
  }
  const limit = [2, 4, 6, 8].includes(Number(query.get("limit")))
    ? Number(query.get("limit"))
    : 4;
  return Response.json(await relatedPage(exclude, desk, after, limit), {
    headers: { "Cache-Control": "no-store" },
  });
}
