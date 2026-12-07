import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const COOKIE = "swan_planner_admin";
function sign(value: string) {
  return createHmac("sha256", process.env.PLANNER_SESSION_SECRET || "missing-secret").update(value).digest("base64url");
}
export function createAdminCookieValue(email: string) {
  const payload = Buffer.from(email.toLowerCase()).toString("base64url") + "." + (Date.now() + 12 * 60 * 60 * 1000);
  return payload + "." + sign(payload);
}
export function verifyAdminRequest(request: NextRequest) {
  const value = request.cookies.get(COOKIE)?.value;
  if (!value) return false;
  const [encodedEmail, expiry, signature] = value.split(".");
  if (!encodedEmail || !expiry || !signature || Number(expiry) < Date.now()) return false;
  const payload = encodedEmail + "." + expiry;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const email = Buffer.from(encodedEmail, "base64url").toString("utf8");
  return email.toLowerCase() === (process.env.PLANNER_ADMIN_EMAIL || "").toLowerCase();
}
export function adminCookieName() { return COOKIE; }
export function validCredentials(email: string, password: string) {
  const expectedEmail = process.env.PLANNER_ADMIN_EMAIL || "";
  const expectedPassword = process.env.PLANNER_ADMIN_PASSWORD || "";
  const a = Buffer.from(email.toLowerCase());
  const b = Buffer.from(expectedEmail.toLowerCase());
  const c = Buffer.from(password);
  const d = Buffer.from(expectedPassword);
  return !!expectedEmail && !!expectedPassword && a.length === b.length && c.length === d.length && timingSafeEqual(a,b) && timingSafeEqual(c,d);
}
