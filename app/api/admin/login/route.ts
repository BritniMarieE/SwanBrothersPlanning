import { NextRequest, NextResponse } from "next/server";
import { adminCookieName, createAdminCookieValue, validCredentials } from "@/lib/admin-auth";
export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!validCredentials(String(body.email || ""), String(body.password || ""))) return NextResponse.json({ error: "We couldn't sign you in. Check your email and password." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookieName(), createAdminCookieValue(String(body.email)), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 12 });
  return response;
}
