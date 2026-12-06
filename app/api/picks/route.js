import { picksPage } from "@/lib/store";

export function GET(request) {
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
  return Response.json(picksPage(lead, after), { headers: { "Cache-Control": "no-store" } });
}
