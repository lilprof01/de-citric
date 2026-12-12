import { NextResponse, type NextRequest } from "next/server";
import { endSession } from "@/server/auth/session";

/**
 * Plain form POST, so the browser does a full page load afterwards: Next keeps recent
 * pages hidden in the DOM (Activity) and no admin data should survive signing out.
 */
export async function POST(request: NextRequest) {
  await endSession();
  return NextResponse.redirect(new URL("/admin/login", request.url), 303);
}
