export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  try {
    const url = new URL(origin);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      url.host === request.headers.get("host")
    );
  } catch {
    return false;
  }
}
export async function limitedBody(req, max) {
  if (Number(req.headers.get("content-length")) > max)
    throw new Error("File exceeds size limit.");
  const reader = req.body?.getReader();
  if (!reader) throw new Error("Empty body.");
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      throw new Error("File exceeds size limit.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
