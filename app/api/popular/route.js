import { popularPage } from "@/lib/store";

export async function GET(request) {
  const query = new URL(request.url).searchParams;
  let after;
  try {
    after = JSON.parse(query.get("after"));
  } catch {
    after = null;
  }
  if (
    !Array.isArray(after) ||
    after.length !== 3 ||
    !Number.isSafeInteger(after[0]) ||
    after[0] > 0 ||
    !Number.isSafeInteger(after[1]) ||
    typeof after[2] !== "string"
  ) {
    return Response.json({ error: "Invalid page cursor" }, { status: 400 });
  }
  const limit = [4, 6, 8, 12].includes(Number(query.get("limit")))
    ? Number(query.get("limit"))
    : 4;
  return Response.json(await popularPage(after, limit), {
    headers: { "Cache-Control": "no-store" },
  });
}
