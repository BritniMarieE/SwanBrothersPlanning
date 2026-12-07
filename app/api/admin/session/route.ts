import { NextRequest, NextResponse } from "next/server";
import { adminCookieName, verifyAdminRequest } from "@/lib/admin-auth";
export async function GET(request: NextRequest) { return NextResponse.json({ isAdmin: verifyAdminRequest(request) }); }
export async function DELETE() { const response = NextResponse.json({ ok: true }); response.cookies.set(adminCookieName(), "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 }); return response; }
