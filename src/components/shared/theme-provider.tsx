"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * attribute="class": matches globals.css's own `@custom-variant dark
 * (&:is(.dark *))` -- next-themes toggles the same .dark class every
 * design-system color token already keys off, no separate wiring needed.
 * defaultTheme="light", enableSystem={false}: an explicit Claro/Oscuro
 * toggle the person controls, not one that silently follows the OS and
 * surprises them mid-session.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
