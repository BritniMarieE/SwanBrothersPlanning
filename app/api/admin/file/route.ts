import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { verifyAdminRequest } from "@/lib/admin-auth";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  if (!verifyAdminRequest(request)) return new NextResponse("Unauthorized", { status: 401 });
  const pathname = request.nextUrl.searchParams.get("path");
  if (!pathname || !pathname.startsWith("planner/")) return new NextResponse("Not found", { status: 404 });
  const blob = await get(pathname, { access: "private" });
  if (!blob || blob.statusCode !== 200) return new NextResponse("Not found", { status: 404 });
  const contentType = blob.blob.contentType;
  // SVGs can contain scripts, so they are always downloaded rather than displayed inline.
  const disposition = contentType === "image/svg+xml" ? "attachment" : "inline";
  return new NextResponse(blob.stream, { headers: { "Content-Type": contentType, "Content-Disposition": disposition, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
