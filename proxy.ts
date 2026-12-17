import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "cafe_session";

const ROLE_PREFIX: Record<string, string> = {
  owner: "/owner",
  partner: "/partner",
  worker: "/worker",
};

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Invalid JWT_SECRET configuration.");
  }

  return new TextEncoder().encode(secret);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected =
    pathname.startsWith("/owner") ||
    pathname.startsWith("/partner") ||
    pathname.startsWith("/worker");

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    const role = payload.role as string;

    const expectedPrefix = ROLE_PREFIX[role];
    if (!expectedPrefix || !pathname.startsWith(expectedPrefix)) {
      // Authenticated, but trying to access a dashboard that isn't theirs.
      return NextResponse.redirect(new URL(expectedPrefix ?? "/login", req.url));
    }

    return NextResponse.next();
  } catch {
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }
}

export const config = {
  matcher: ["/owner/:path*", "/partner/:path*", "/worker/:path*"],
};
