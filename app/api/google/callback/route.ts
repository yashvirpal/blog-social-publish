import { NextRequest, NextResponse } from "next/server";
import { exchangeGoogleCode } from "@/lib/gmail";

// Derived from GOOGLE_REDIRECT_URI rather than request.url: behind Docker's
// port mapping, request.url resolves to the container's internal listening
// port (3000), not the externally-visible one (e.g. 3001).
function appOrigin(): string {
  return new URL(process.env.GOOGLE_REDIRECT_URI ?? "http://localhost:3000").origin;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const error = request.nextUrl.searchParams.get("error");
  const origin = appOrigin();

  if (error) {
    return NextResponse.redirect(new URL(`/settings?error=${encodeURIComponent(error)}`, origin));
  }
  if (!code) {
    return NextResponse.redirect(new URL("/settings?error=missing_code", origin));
  }

  try {
    await exchangeGoogleCode(code);
    return NextResponse.redirect(new URL("/settings?connected=1", origin));
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown_error";
    return NextResponse.redirect(new URL(`/settings?error=${encodeURIComponent(message)}`, origin));
  }
}
