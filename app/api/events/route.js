import { sameOrigin, limitedBody } from "@/lib/http";
import { execute } from "@/lib/store";
const slots = [
  "headline-strip",
  "most-read",
  "lead",
  "flash",
  "editors-pick",
  "bulletin",
  "listing",
  "related",
  "whatsapp",
  "facebook",
  "instagram",
  "copy-link",
];
export async function POST(req) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  let e;
  try {
    e = JSON.parse((await limitedBody(req, 1600)).toString());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (
    !e ||
    !/^[a-f0-9-]{36}$/.test(e.id) ||
    typeof e.page !== "string" ||
    e.page.length > 120 ||
    !/^\/(|search|updates|section\/[a-z]+|story\/[a-z0-9-]+)$/.test(e.page) ||
    !["view", "click", "impression", "read15"].includes(e.type)
  )
    return new Response(null, { status: 400 });
  const element = ["click", "impression"].includes(e.type);
  if (
    element &&
    (!slots.includes(e.slot) ||
      typeof e.target !== "string" ||
      !/^[a-z0-9-]{1,90}$/.test(e.target))
  )
    return new Response(null, { status: 400 });
  const source = [
    "whatsapp",
    "shared-link",
    "direct",
    "search",
    "social",
    "internal",
    "referral",
  ].includes(e.source)
    ? e.source
    : "direct";
  await execute("INSERT OR IGNORE INTO events VALUES(?,?,?,?,?,?,?)",
      e.id,
      e.type,
      e.page,
      element ? e.slot : "",
      element ? e.target : "",
      source,
      Date.now(),
    );
  return new Response(null, { status: 204 });
}
