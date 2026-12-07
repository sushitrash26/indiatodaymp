import { picksPage } from "@/lib/store";

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  const lead = query.get("lead");
  let after;
  try {
    after = JSON.parse(query.get("after"));
  } catch {
    after = null;
  }
  if (!lead || !Array.isArray(after) || after.length !== 3 ||
      ![0, 1].includes(after[0]) || !Number.isSafeInteger(after[1]) ||
      typeof after[2] !== "string") {
    return Response.json({ error: "Invalid page cursor" }, { status: 400 });
  }
  const limit = [3, 6, 9].includes(Number(query.get("limit"))) ? Number(query.get("limit")) : 3;
  return Response.json(await picksPage(lead, after, limit), { headers: { "Cache-Control": "no-store" } });
}
