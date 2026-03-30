import { type NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";
import { ROUTES } from "@/lib/routes";

/**
 * Authentication middleware.
 *
 * Handles three scenarios:
 * 1. JWT in query params — persists it in an httpOnly cookie and redirects cleanly.
 * 2. No token and root path — allows through to show the "waiting for auth" page.
 * 3. No token on any other route — redirects to root.
 *
 * @param request - The incoming request from Next.js edge runtime.
 */
export function middleware(request: NextRequest) {
	const { searchParams, pathname } = request.nextUrl;
	const jwtParam = searchParams.get("jwt");

	if (jwtParam) {
		const url = request.nextUrl.clone();
		url.searchParams.delete("jwt");
		url.pathname = ROUTES.SUPERVISORS;

		const response = NextResponse.redirect(url);
		response.cookies.set(AUTH_COOKIE_NAME, jwtParam, {
			/** Not accessible via document.cookie — mitigates XSS token theft. */
			httpOnly: true,
			/** Only sent over HTTPS in production; false in dev for localhost. */
			secure: process.env.NODE_ENV === "production",
			/** Allows the cookie on top-level navigations (external redirects) while blocking cross-site sub-requests (CSRF). */
			sameSite: "lax",
			/** Available across all routes. */
			path: "/",
		});
		return response;
	}

	const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

	if (!token && pathname === ROUTES.HOME) {
		return NextResponse.next();
	}

	if (!token) {
		const url = request.nextUrl.clone();
		url.pathname = ROUTES.HOME;
		return NextResponse.redirect(url);
	}

	return NextResponse.next();
}

/** Exclude static assets and images from middleware processing. */
export const config = {
	matcher: [
		"/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
	],
};
