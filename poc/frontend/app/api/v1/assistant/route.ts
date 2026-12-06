import { NextRequest, NextResponse } from "next/server";

const origin = process.env.INTELLIGENCE_ORIGIN ?? "http://127.0.0.1:5301";
const maxBytes = 12 * 1024;
const error = (status: number) => NextResponse.json({error: "assistant_unavailable"}, {status});

export async function POST(request: NextRequest) {
  const expectedOrigin = process.env.PORTFOLIO_FRONTEND_ORIGIN ?? "http://127.0.0.1:3301";
  if (request.headers.get("origin") !== expectedOrigin) return error(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return error(415);
  const reader = request.body?.getReader();
  if (!reader) return error(400);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) { await reader.cancel(); return error(413); }
      chunks.push(value);
    }
    const upstream = await fetch(new URL("/api/v1/assistant/chat", origin), {
      method: "POST", headers: {"Content-Type": "application/json", Accept: "application/json", Origin: new URL(origin).origin,
        "X-Knowledge-Version": request.headers.get("X-Knowledge-Version") ?? "",
        ...(process.env.ASSISTANT_SERVICE_SECRET ? {"X-Assistant-Service": process.env.ASSISTANT_SERVICE_SECRET} : {})},
      body: Buffer.concat(chunks), cache: "no-store", redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)])
    });
    if (upstream.status === 409)
      return NextResponse.json({error: "knowledge_version_mismatch"}, {status: 409});
    if (!upstream.ok) return error(upstream.status < 500 ? upstream.status : 503);
    return NextResponse.json(await upstream.json(), {headers: {"Cache-Control": "no-store"}});
  } catch { return error(503); }
}
