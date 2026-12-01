import { NextResponse } from "next/server";
import { handleEnquiry } from "@/lib/enquiry";
import { clientIp, sameOrigin } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, error: "bad_origin" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const r = await handleEnquiry(body, clientIp(req));
  return NextResponse.json(r.body, { status: r.status });
}
