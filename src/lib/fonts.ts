// import localFont from "next/font/local";

/**
 * Self-hosted Santander corporate typeface (SantanderText), aligned with lupita-frontend.
 *
 * Replaces Geist (next/font/google): behind the corporate proxy (self-signed cert) the
 * download to Google Fonts fails and the app falls back to a system font. Self-hosting
 * removes the external network dependency entirely and matches the brand typeface.
 *
 * Only SantanderText is used — lupita-frontend has SantanderHeadline font files but never
 * declares an @font-face for it or uses it anywhere, so it isn't carried over here either.
 *
 * Only weights 300/400/700 (+ italics) exist in the org's licensed self-hosted set — there are
 * no Medium(500)/SemiBold(600) static instances anywhere, including in lupita-frontend, which
 * itself uses Tailwind's font-medium/font-semibold utilities against this same limited set.
 * The browser's font-matching algorithm resolves those to the nearest available weight (400/700
 * respectively). This matches lupita's actual production behavior, not a regression.
 *
 * TEMPORARILY DISABLED: the actual .woff2 files (binary assets) never shipped —
 * src/assets/fonts/ only has a .gitkeep. next/font/local throws at build time when
 * the files it's pointed at don't exist, so the real call is commented out below
 * and `--font-sans` falls back to a system font stack (see app/globals.css :root).
 * Drop the six SantanderTextW05-*.woff2 files into src/assets/fonts/ and restore
 * the block below to bring back the real corporate typeface.
 */
// export const santanderText = localFont({
//   src: [
//     {
//       path: "../assets/fonts/SantanderTextW05-Regular.woff2",
//       weight: "400",
//       style: "normal",
//     },
//     {
//       path: "../assets/fonts/SantanderTextW05-Italic.woff2",
//       weight: "400",
//       style: "italic",
//     },
//     {
//       path: "../assets/fonts/SantanderTextW05-Light.woff2",
//       weight: "300",
//       style: "normal",
//     },
//     {
//       path: "../assets/fonts/SantanderTextW05-LightIt.woff2",
//       weight: "300",
//       style: "italic",
//     },
//     {
//       path: "../assets/fonts/SantanderTextW05-Bold.woff2",
//       weight: "700",
//       style: "normal",
//     },
//     {
//       path: "../assets/fonts/SantanderTextW05-BoldItalic.woff2",
//       weight: "700",
//       style: "italic",
//     },
//   ],
//   variable: "--font-sans",
// });
export const santanderText = { variable: "" };
