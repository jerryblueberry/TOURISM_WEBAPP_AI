import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";

export default async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("admin_token")?.value;

  // API is proxied to Express (auth enforced there). Allow all /api through.
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const publicExact = ["/", "/admin/login", "/admin/signup", "/admin/forgot-password"];
  if (publicExact.includes(pathname) || !pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  // Protect admin routes (except login and signup)
  if (pathname.startsWith("/admin")) {
    // Allow login and signup pages
    if (pathname === "/admin/login" || pathname === "/admin/signup" || pathname === "/admin/forgot-password") {
      // If already authenticated, redirect to dashboard
      if (token) {
        const decoded = await verifyToken(token);
        if (decoded && decoded.adminId) {
          return NextResponse.redirect(new URL("/admin", request.url));
        }
      }
      const response = NextResponse.next();
      // Add pathname header for layout to check
      response.headers.set("x-pathname", pathname);
      return response;
    }

    // Check authentication for other admin routes
    if (!token) {
      const signInUrl = new URL("/admin/login", request.url);
      signInUrl.searchParams.set("redirect_url", pathname);
      return NextResponse.redirect(signInUrl);
    }

    // Verify token
    const decoded = await verifyToken(token);
    if (!decoded || !decoded.adminId) {
      // Invalid token, redirect to login
      const signInUrl = new URL("/admin/login", request.url);
      signInUrl.searchParams.set("redirect_url", pathname);
      const response = NextResponse.redirect(signInUrl);
      // Clear invalid token
      response.cookies.delete("admin_token");
      return response;
    }
    
    // Add pathname header for layout
    const response = NextResponse.next();
    response.headers.set("x-pathname", pathname);
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("x-pathname", pathname);
  return response;
}

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
