"use server";

// Server Actions — auth (sign-out)

import { redirect } from "next/navigation";
import { logger } from "@/lib/logger";
import { ROUTES } from "@/lib/routes";
import { clearAuthCookie } from "./session";

/**
 * Signs the current user out: clears the httpOnly auth cookie and redirects
 * to the home page, which in turn redirects to the Unified Login (LRU)
 * sign-in portal since there is no longer a session (see app/page.tsx).
 *
 * Invoked directly from the Navbar's (client) sign-out button — Server
 * Actions can be called imperatively without a wrapping <form>.
 */
export async function signOutAction(): Promise<void> {
  logger.info("AUTH_SIGN_OUT");
  await clearAuthCookie();
  redirect(ROUTES.HOME);
}
