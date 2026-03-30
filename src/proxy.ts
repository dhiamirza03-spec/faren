import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { sessionCookieName } from "@/lib/auth";

const protectedRoutes = ["/dashboard"];
const authRoutes = ["/login"];
const roles = ["admin", "kasir", "owner"] as const;

export function proxy(request: NextRequest) {
  const session = request.cookies.get(sessionCookieName)?.value;
  const { pathname } = request.nextUrl;

  const isProtected = protectedRoutes.some((route) => pathname.startsWith(route));
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  if (isProtected && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const restrictedRole = roles.find((role) => pathname.startsWith(`/dashboard/${role}`));

  if (session && restrictedRole) {
    try {
      const [body] = session.split(".");
      const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as {
        user?: { role?: string };
      };

      if (payload.user?.role && payload.user.role !== restrictedRole) {
        return NextResponse.redirect(new URL(`/dashboard/${payload.user.role}`, request.url));
      }
    } catch {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard/:path*"],
};
